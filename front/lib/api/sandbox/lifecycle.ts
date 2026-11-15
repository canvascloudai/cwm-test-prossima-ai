import { UdayFileSystem } from "@app/lib/api/file_system/uday_file_system";
import {
  ensurePodStateOnWake,
  setupPodStateOnColdStart,
} from "@app/lib/api/sandbox/db";
import {
  ensureSandboxEgressOnExec,
  prepareSandboxEgressBeforeMount,
} from "@app/lib/api/sandbox/egress";
import { frameSandboxOnlyMounts } from "@app/lib/api/sandbox/frame_mounts";
import { getSandboxImage } from "@app/lib/api/sandbox/image";
import type { SandboxRuntimeOwner } from "@app/lib/api/sandbox/owner";
import { podSandboxOnlyMounts } from "@app/lib/api/sandbox/pod_mounts";
import type { Authenticator } from "@app/lib/auth";
import { ConversationSandboxAdapter } from "@app/lib/resources/conversation_sandbox_adapter";
import type { ConversationSandboxScope } from "@app/lib/resources/conversation_sandbox_adapter";
import type { FileResource } from "@app/lib/resources/file_resource";
import { FrameSandboxAdapter } from "@app/lib/resources/frame_sandbox_adapter";
import type { FrameSandboxScope } from "@app/lib/resources/frame_sandbox_adapter";
import { PodSandboxAdapter } from "@app/lib/resources/pod_sandbox_adapter";
import type {
  EnsureSandboxResult,
  SandboxActivationMode,
  SandboxResource,
} from "@app/lib/resources/sandbox_resource";
import type { SpaceResource } from "@app/lib/resources/space_resource";
import logger from "@app/logger/logger";
import type { ConversationWithoutContentType } from "@app/types/assistant/conversation";
import { Ok, type Result } from "@app/types/shared/result";
import { assertNever } from "@app/types/shared/utils/assert_never";

const SANDBOX_RUNTIME_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export interface EnsureSandboxReadyResult {
  sandbox: SandboxResource;
  freshlyCreated: boolean;
}

export type EnsureSandboxReadyWithScopeResult<TScope> =
  EnsureSandboxReadyResult & { scope: TScope };

type SandboxReadyConfig<TScope> = {
  ensureActive: () => Promise<Result<EnsureSandboxResult<TScope>, Error>>;
  // Everything scope-dependent is derived from the scope ensureActive
  // resolved INSIDE the lifecycle lock — never from state the caller read
  // before it. A scope transition (conversation move) holds the same lock,
  // so this config cannot be built from a pod association that a concurrent
  // move already changed.
  deriveConfig: (scope: TScope) => {
    getFileSystem: () => Promise<Result<UdayFileSystem, Error>>;
    runtimeOwner: SandboxRuntimeOwner;
    // Which owner policy file (`w/{wId}/sandboxes/{ownerId}.json`) this
    // sandbox's egress is scoped to — the owner's own sId.
    egressPolicyOwnerId: string;
    // Inherited pod policy layer for a sandbox running inside a pod.
    egressPolicyPodId?: string;
  };
};

function sandboxOwnerHasPersistentState(owner: SandboxRuntimeOwner): boolean {
  switch (owner.kind) {
    case "conversation":
      return false;
    case "frame":
      return true;
    default:
      assertNever(owner);
  }
}

// /!\ All sandbox-touching tools must use the owner-specific ready helper rather than calling
// the owner adapter directly, otherwise the sandbox mounts (GCS FUSE or S3 Mountpoint, per the
// selected adapter) and the egress forwarder bring-up will be skipped.
async function ensureOwnerSandboxReady<TScope>(
  auth: Authenticator,
  { ensureActive, deriveConfig }: SandboxReadyConfig<TScope>
): Promise<Result<EnsureSandboxReadyWithScopeResult<TScope>, Error>> {
  const ensureResult = await ensureActive();
  if (ensureResult.isErr()) {
    return ensureResult;
  }

  const { sandbox, freshlyCreated, wokeFromSleep, scope } = ensureResult.value;
  const {
    getFileSystem,
    runtimeOwner,
    egressPolicyOwnerId,
    egressPolicyPodId,
  } = deriveConfig(scope);

  const shouldRefreshRuntime =
    freshlyCreated ||
    wokeFromSleep ||
    !sandbox.lastRuntimeRefreshAt ||
    Date.now() - sandbox.lastRuntimeRefreshAt.getTime() >=
      SANDBOX_RUNTIME_REFRESH_INTERVAL_MS;

  if (!shouldRefreshRuntime) {
    return new Ok({ sandbox, freshlyCreated, scope });
  }

  // Synchronous and cheap.
  const imageResult = getSandboxImage(auth);
  if (imageResult.isErr()) {
    logger.error(
      { err: imageResult.error },
      "Failed to get sandbox image for sandbox mount"
    );
    return imageResult;
  }
  const image = imageResult.value;

  // The egress-on-exec check (a full forwarder restart after a wake) never
  // touches the storage broker's firewall, which the credential refresh
  // re-applies before writing tokens, so the wake path below runs it
  // alongside the refresh (egress errors still take precedence) instead of
  // serially after it (upstream #33216, ported to both mount arms: the S3
  // arm's remount runs as root, out of the agent-uid-scoped nftables rules,
  // exactly like the GCS arm's gcsfuse).
  const ensureEgressOnExec = () =>
    ensureSandboxEgressOnExec(auth, sandbox, {
      runtimeOwner,
      egressPolicyOwnerId,
      egressPolicyPodId,
      wokeFromSleep,
    });

  // Only mount on first creation. e2b preserves the FUSE mount and the
  // root-owned token server across betaPause + connect (verified empirically),
  // so on wake we just need fresh per-mount credentials (the S3 arm remounts
  // with a freshly staged session instead).
  if (freshlyCreated) {
    // The image seeds /etc/uday/ca-bundle.pem with system roots, and the
    // mount daemon (gcsfuse or mount-s3) runs as root to its storage
    // endpoint, which the in-sandbox nftables ruleset never touches: every
    // rule is scoped to the non-root Front exec UIDs (1002 and 1003) and the
    // chains default to accept, so root egress is never dropped, even
    // mid-setup. The dev-unrestricted branch tears down the general table
    // but recreates the dedicated storage broker drops, so it's safe to
    // overlap too. Egress prep can therefore run alongside the sandbox
    // mount, with egress errors still taking precedence.
    const [prepResult, mountResult] = await Promise.all([
      prepareSandboxEgressBeforeMount(auth, sandbox, {
        runtimeOwner,
        egressPolicyOwnerId,
        egressPolicyPodId,
      }),
      (async () => {
        const fsResult = await getFileSystem();
        if (fsResult.isErr()) {
          return fsResult;
        }
        return fsResult.value.setupSandboxMount(sandbox, image);
      })(),
    ]);
    if (prepResult.isErr()) {
      return prepResult;
    }
    if (mountResult.isErr()) {
      return mountResult;
    }

    // Persistent-state bring-up (databases + litestream replica) must run
    // strictly AFTER the mounts (the S3 arm's restore reads through the
    // replica mount) and is awaited: `invoke` awaits the owner-specific
    // ready helper, which guarantees no function runs before the restore and
    // daemon startup complete. Conversation sandboxes do not own state.
    if (sandboxOwnerHasPersistentState(runtimeOwner)) {
      const stateResult = await setupPodStateOnColdStart(auth, sandbox, {
        image,
        // Owner sId discriminates the state prefix: the pod space's sId for
        // Pods (E-series S3 arm), the Frame file's sId for Frames.
        podId: runtimeOwner.frameId,
      });
      if (stateResult.isErr()) {
        // status=running was already committed by ensureActive, and this
        // block only runs when freshlyCreated — a plain Err would make the
        // NEXT call take the warm path and happily serve a half-initialized
        // sandbox (unrestored databases, no litestream daemon). Request a
        // kill instead: ensureActive's kill-requested branch destroys and
        // recreates on the next access, re-running this setup from scratch.
        logger.error(
          { err: stateResult.error, sandboxId: sandbox.sId },
          "Sandbox state cold start failed — requesting sandbox kill so the next access recreates it."
        );
        await sandbox.requestKill();
        return stateResult;
      }
    }

    const ensureEgressResult = await ensureEgressOnExec();
    if (ensureEgressResult.isErr()) {
      return ensureEgressResult;
    }
  } else {
    // The egress check (a full forwarder restart after a wake) is the same
    // setup the creation branch above already overlaps with the sandbox
    // mount, for the same reasons: it never touches the storage broker's
    // firewall, which the refresh re-applies before writing tokens. So it
    // runs alongside the credential refresh, with egress errors still
    // taking precedence.
    const [refreshResult, ensureEgressResult] = await Promise.all([
      (async () => {
        const fsResult = await getFileSystem();
        if (fsResult.isErr()) {
          return fsResult;
        }
        return fsResult.value.refreshSandboxMount(sandbox, image);
      })(),
      ensureEgressOnExec(),
    ]);
    if (ensureEgressResult.isErr()) {
      return ensureEgressResult;
    }
    if (refreshResult.isErr()) {
      return refreshResult;
    }

    // S3 arm only (the guard inside is the capability): restart the
    // litestream daemon onto a freshly staged session so replication
    // resumes at wake instead of waiting for the pre-sleep flush. The
    // GCS arm needs nothing here — the snapshot preserves daemon, socket,
    // mounts and databases. Non-fatal: the pre-sleep flush re-runs the
    // same refresh under its don't-pause contract.
    if (wokeFromSleep && sandboxOwnerHasPersistentState(runtimeOwner)) {
      const wakeResult = await ensurePodStateOnWake(auth, sandbox, {
        image,
        podId: runtimeOwner.frameId,
      });
      if (wakeResult.isErr()) {
        logger.warn(
          { err: wakeResult.error, sandboxId: sandbox.sId },
          "Sandbox state wake refresh failed — replication recovers on the next pre-sleep flush."
        );
      }
    }
  }

  await sandbox.updateLastRuntimeRefreshAt(new Date());

  return new Ok({ sandbox, freshlyCreated, scope });
}

const inFlightConversationReady = new Map<
  string,
  Promise<Result<EnsureSandboxReadyWithScopeResult<ConversationSandboxScope>, Error>>
>();

export async function ensureConversationSandboxReadyWithScope(
  auth: Authenticator,
  conversation: ConversationWithoutContentType
): Promise<
  Result<EnsureSandboxReadyWithScopeResult<ConversationSandboxScope>, Error>
> {
  const key = `${auth.getNonNullableWorkspace().sId}:${conversation.sId}`;
  const inFlight = inFlightConversationReady.get(key);
  if (inFlight) {
    return inFlight;
  }

  const run = ensureConversationSandboxReadyRun(auth, conversation).finally(
    () => inFlightConversationReady.delete(key)
  );
  inFlightConversationReady.set(key, run);
  return run;
}

async function ensureConversationSandboxReadyRun(
  auth: Authenticator,
  conversation: ConversationWithoutContentType
): Promise<
  Result<EnsureSandboxReadyWithScopeResult<ConversationSandboxScope>, Error>
> {
  // Only the conversation's identity is trusted from the caller: it is
  // typically an agent-loop snapshot, and a move — possibly issued by this
  // very agent — can change the pod association mid-loop. The adapter
  // re-resolves spaceId from the database INSIDE the lifecycle lock, and
  // everything scope-dependent below derives from that resolved value.
  return ensureOwnerSandboxReady(auth, {
    ensureActive: () =>
      ConversationSandboxAdapter.ensureSandboxActive(auth, conversation),
    // Pod-level sandbox config applies to everything running in the Pod: a
    // conversation inside a Pod receives the Pod's env vars and HTTPS
    // secrets at creation, and inherits the Pod's egress policy as a
    // read-only layer (egressPolicyPodId). Its own policy file stays
    // conversation-scoped — on-the-fly domain approvals land there, exactly
    // like conversations outside a Pod.
    deriveConfig: (scope) => ({
      getFileSystem: () =>
        UdayFileSystem.forConversation(auth, {
          ...conversation,
          spaceId: scope.spaceId,
        }),
      runtimeOwner: {
        kind: "conversation",
        conversationId: conversation.sId,
        spaceId: scope.spaceId,
      },
      egressPolicyOwnerId: conversation.sId,
      egressPolicyPodId: scope.spaceId ?? undefined,
    }),
  });
}

export async function ensureConversationSandboxReady(
  auth: Authenticator,
  conversation: ConversationWithoutContentType
): Promise<Result<EnsureSandboxReadyResult, Error>> {
  return ensureConversationSandboxReadyWithScope(auth, conversation);
}

/**
 * Start bringing the conversation's Computer up without waiting for it, so a likely upcoming
 * Computer command finds it warm. Failures are only logged: the next real command runs the same
 * readiness path and reports its own error.
 */
export function prewarmConversationSandbox(
  auth: Authenticator,
  conversation: ConversationWithoutContentType
): void {
  const logContext = {
    conversationId: conversation.sId,
    workspaceId: auth.getNonNullableWorkspace().sId,
  };
  void ensureConversationSandboxReady(auth, conversation).then(
    (result) => {
      if (result.isErr()) {
        logger.warn(
          { ...logContext, err: result.error },
          "Conversation sandbox pre-warm failed"
        );
      }
    },
    (err) => {
      logger.error(
        { ...logContext, err },
        "Conversation sandbox pre-warm threw"
      );
    }
  );
}

export async function ensurePodSandboxReady(
  auth: Authenticator,
  pod: SpaceResource
): Promise<Result<EnsureSandboxReadyResult, Error>> {
  return ensureOwnerSandboxReady(auth, {
    // A pod's scope is immutable (the pod's own identity), so ensureActive
    // returns a constant scope and deriveConfig ignores it.
    ensureActive: () => PodSandboxAdapter.ensureSandboxActive(auth, pod),
    deriveConfig: () => ({
      getFileSystem: () =>
        UdayFileSystem.forPod(auth, pod, {
          sandboxOnlyMounts: podSandboxOnlyMounts(pod),
        }),
      runtimeOwner: {
        kind: "frame",
        frameId: pod.sId,
        spaceId: pod.sId,
      },
      egressPolicyOwnerId: pod.sId,
    }),
  });
}

/**
 * Readiness for a Frame-owned sandbox (upstream Frame subsystem: a
 * FileResource-backed persistent-state sandbox — databases + publications).
 * The frame's space association is re-resolved inside the lifecycle lock;
 * when the frame lives in a pod its egress inherits the pod's policy layer.
 */
export async function ensureFrameSandboxReady(
  auth: Authenticator,
  frame: FileResource,
  mode: SandboxActivationMode = {}
): Promise<
  Result<EnsureSandboxReadyWithScopeResult<FrameSandboxScope>, Error>
> {
  return ensureOwnerSandboxReady(auth, {
    ensureActive: () =>
      FrameSandboxAdapter.ensureSandboxActive(auth, frame, mode),
    deriveConfig: (scope) => ({
      getFileSystem: () =>
        UdayFileSystem.forFrameSandboxProvisioning(auth, frame, {
          sandboxOnlyMounts: frameSandboxOnlyMounts(frame),
        }),
      runtimeOwner: {
        kind: "frame",
        frameId: frame.sId,
        spaceId: scope.spaceId,
      },
      egressPolicyOwnerId: frame.sId,
      egressPolicyPodId: scope.spaceId ?? undefined,
    }),
  });
}
