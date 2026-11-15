import type { DriveItem } from "@connectors/connectors/microsoft/lib/types";
import { connectorsConfig } from "@connectors/connectors/shared/config";
import {
  getConnectorsStorage,
  type StorageFileHandle,
} from "@connectors/lib/file_storage";
import type { ModelId } from "@connectors/types";
import { normalizeError } from "@connectors/types";
import type { Result } from "@uday-tt/client";
import { Err, Ok } from "@uday-tt/client";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
import { parser } from "stream-json";
import Assembler from "stream-json/Assembler";
import Ignore from "stream-json/filters/Ignore";
import Pick from "stream-json/filters/Pick";
import StreamArray from "stream-json/streamers/StreamArray";

/**
 * The Microsoft delta-sync file format (D0, issue #53).
 *
 * One module owns the format: streaming JSON write of the delta data and
 * streaming read-back, through the connectors storage facade
 * (STORAGE_BACKEND=gcs unchanged | s3). Streaming on BOTH sides is
 * deliberate: the delta can exceed JavaScript's ~512MB string limit, so it
 * is never fully stringified or buffered.
 */

// Delta data stored in object storage for Microsoft incremental sync batch
// processing.
export interface DeltaDataInGCS {
  deltaLink: string;
  rootNodeIds: string[];
  sortedChangedItems: DriveItem[];
  totalItems: number;
}

// D0: the connectors storage facade (STORAGE_BACKEND switch) replaces the
// direct GCS bucket singleton.
export function deltaSyncFile(gcsFilePath: string): StorageFileHandle {
  return getConnectorsStorage().file(
    connectorsConfig.getUdayTmpSyncBucketName(),
    gcsFilePath
  );
}

// Creates a readable stream that yields JSON chunks for DeltaDataInGCS.
// This avoids calling JSON.stringify on the entire object, which can fail
// with "Invalid string length" for large arrays (JavaScript string limit ~512MB).
export function createDeltaJsonStream(
  deltaLink: string,
  rootNodeIds: string[],
  sortedChangedItems: DriveItem[],
  totalItems: number
): Readable {
  let index = 0;
  let sentHeader = false;
  let sentFooter = false;

  return new Readable({
    read() {
      if (!sentHeader) {
        // Write the opening of the JSON object and all fields except the array items
        const header =
          `{"deltaLink":${JSON.stringify(deltaLink)}` +
          `,"rootNodeIds":${JSON.stringify(rootNodeIds)}` +
          `,"totalItems":${totalItems}` +
          `,"sortedChangedItems":[`;
        this.push(header);
        sentHeader = true;
        return;
      }

      if (index < sortedChangedItems.length) {
        // Write each item individually (each item is small enough to stringify)
        const prefix = index > 0 ? "," : "";
        this.push(prefix + JSON.stringify(sortedChangedItems[index]));
        index++;
        return;
      }

      if (!sentFooter) {
        // Close the array and object
        this.push("]}");
        sentFooter = true;
        return;
      }

      // Signal end of stream
      this.push(null);
    },
  });
}

// Reads delta data from storage using streaming JSON parsing.
// This avoids calling buffer.toString() which can fail with "Invalid string length"
// for very large files (JavaScript string limit ~512MB).
// Narrows the assembled stream-json value to DeltaDataInGCS ([GEN4]: no
// cast — the fields the consumers destructure must be present and typed).
function isDeltaData(value: unknown): value is DeltaDataInGCS {
  return (
    typeof value === "object" &&
    value !== null &&
    "deltaLink" in value &&
    "rootNodeIds" in value &&
    "sortedChangedItems" in value &&
    "totalItems" in value
  );
}

// Uses stream-json's Assembler to reconstruct the object from a token stream.
export async function readDeltaFromGCSStream(
  file: StorageFileHandle
): Promise<DeltaDataInGCS> {
  const readStream = file.createReadStream();
  const jsonParser = parser();

  try {
    const assembler = Assembler.connectTo(jsonParser);
    const done = new Promise<DeltaDataInGCS>((resolve, reject) => {
      assembler.on("done", (asm: Assembler) => {
        if (isDeltaData(asm.current)) {
          resolve(asm.current);
          return;
        }
        reject(new Error("Delta file stream assembled an unexpected shape"));
      });
      jsonParser.on("error", reject);
    });

    // `pipeline()` ensures both streams are torn down on error or completion, releasing the
    // underlying TLS socket back to the agent pool.
    const [, result] = await Promise.all([
      pipeline(readStream, jsonParser),
      done,
    ]);
    return result;
  } finally {
    readStream.destroy();
    jsonParser.destroy();
  }
}

/**
 * Write the delta data to storage, streaming both directions (the writer
 * side of the format). `pipeline` resolves only after the storage backend
 * confirms the upload — the facade's write-stream lifecycle guarantees it.
 */
export async function saveDeltaDataToStorage({
  connectorId,
  deltaLink,
  driveId,
  gcsFilePath,
  rootNodeIds,
  sortedChangedItems,
  timestamp,
  totalItems,
}: {
  connectorId: ModelId;
  deltaLink: string;
  driveId: string;
  gcsFilePath: string;
  rootNodeIds: string[];
  sortedChangedItems: DriveItem[];
  timestamp: number;
  totalItems: number;
}): Promise<void> {
  // Use streaming JSON write to avoid "Invalid string length" error
  // when the delta data is too large to stringify at once.
  const jsonStream = createDeltaJsonStream(
    deltaLink,
    rootNodeIds,
    sortedChangedItems,
    totalItems
  );

  const writeStream = deltaSyncFile(gcsFilePath).createWriteStream({
    contentType: "application/json",
    metadata: {
      connectorId: connectorId.toString(),
      driveId,
      timestamp: timestamp.toString(),
      type: "microsoft-delta-sync",
    },
  });

  await pipeline(jsonStream, writeStream);
}

// One windowed batch of the delta file (upstream's batched incremental
// sync): the metadata fields plus the [startIndex, startIndex + batchSize)
// window of `sortedChangedItems`.
export interface DeltaBatchFromGCS {
  deltaLink: string;
  rootNodeIds: string[];
  totalItems: number;
  batch: DriveItem[];
}

// Runtime validation of the delta file's metadata (every field but the
// changed-items array). The cursor logic trusts `totalItems`, so the parsed
// JSON must be validated with a type guard rather than cast
// (no-unsafe-type-assertions).
function isDeltaMetadata(
  value: unknown
): value is Omit<DeltaDataInGCS, "sortedChangedItems"> {
  return (
    typeof value === "object" &&
    value !== null &&
    "deltaLink" in value &&
    typeof value.deltaLink === "string" &&
    "totalItems" in value &&
    typeof value.totalItems === "number" &&
    "rootNodeIds" in value &&
    Array.isArray(value.rootNodeIds) &&
    value.rootNodeIds.every((id) => typeof id === "string")
  );
}

// The read heartbeats at most this often while items keep arriving. Well
// under the 5 minute heartbeatTimeout of the delta-processing activity.
const DELTA_READ_HEARTBEAT_INTERVAL_MS = 30_000;

/**
 * Reads only the [startIndex, startIndex + batchSize) window of
 * `sortedChangedItems` from a delta file, plus the (small) metadata fields
 * (upstream's windowed batch reader, ported onto the connectors storage
 * facade so it serves the STORAGE_BACKEND switch).
 *
 * The changed-items array can hold hundreds of thousands of DriveItems;
 * materializing it whole (as a previous implementation did, times the
 * concurrent delta activities) OOMs the worker. Here two branches read off a
 * single token stream: one strips the array and assembles only the metadata,
 * the other streams the array element by element and keeps just the requested
 * window, so peak memory is bounded to `batchSize` items regardless of delta
 * size.
 *
 * `sortedChangedItems` is written pre-sorted, so windowing by array index is
 * stable across successive batches of the same file.
 *
 * @cc [owner:tdraier,label:performance] delta-read-heartbeats
 * The read MUST call `heartbeat` before consuming the file and then at least
 * once per `DELTA_READ_HEARTBEAT_INTERVAL_MS` of wall-clock time while array
 * items keep arriving, so a read that outlasts the activity's
 * heartbeatTimeout is not timed out while it is making progress. A stalled
 * source MUST NOT be kept alive by heartbeats. When `heartbeat` rejects, the
 * read MUST stop and destroy its streams, and the rejection MUST be returned
 * as the `Err` value unchanged so the activity boundary rethrows Temporal's
 * cancellation as is.
 */
export async function readDeltaBatchFromStorageStream(
  file: StorageFileHandle,
  startIndex: number,
  batchSize: number,
  heartbeat: () => Promise<void>
): Promise<Result<DeltaBatchFromGCS, Error>> {
  const readStream = file.createReadStream();
  const jsonParser = parser();

  // Branch 1: everything except the big array -> assembled metadata.
  const ignore = new Ignore({ filter: "sortedChangedItems" });
  const metaAssembler = Assembler.connectTo(ignore);

  // Branch 2: the array, streamed element by element; keep only the window.
  const pick = new Pick({ filter: "sortedChangedItems" });
  const streamArray = new StreamArray();
  const endIndex = startIndex + batchSize;
  const batch: DriveItem[] = [];

  try {
    await heartbeat();
    let lastHeartbeatAt = Date.now();

    const metaDone = new Promise<unknown>((resolve, reject) => {
      metaAssembler.on("done", (asm: Assembler) => resolve(asm.current));
      ignore.on("error", reject);
    });

    // Async iteration (rather than a "data" listener) so the heartbeat can be
    // awaited inline: the array stream is not read while a heartbeat is in
    // flight, which keeps backpressure on the storage stream and lets the
    // heartbeat's rejection (activity cancelled or timed out) abort the read.
    const itemsDone = (async () => {
      for await (const chunk of streamArray) {
        const { key, value }: { key: number; value: DriveItem } = chunk;
        if (key >= startIndex && key < endIndex) {
          batch.push(value);
        }
        if (Date.now() - lastHeartbeatAt >= DELTA_READ_HEARTBEAT_INTERVAL_MS) {
          await heartbeat();
          lastHeartbeatAt = Date.now();
        }
      }
    })();

    // Reject if the source or parser fails; never resolves on its own.
    const sourceError = new Promise<never>((_resolve, reject) => {
      readStream.on("error", reject);
      jsonParser.on("error", reject);
      pick.on("error", reject);
    });

    readStream.pipe(jsonParser);
    jsonParser.pipe(ignore);
    jsonParser.pipe(pick).pipe(streamArray);

    const meta = await Promise.race([
      Promise.all([metaDone, itemsDone]).then(([m]) => m),
      sourceError,
    ]);

    if (!isDeltaMetadata(meta)) {
      return new Err(new Error("Delta file metadata is missing or malformed."));
    }

    return new Ok({
      deltaLink: meta.deltaLink,
      rootNodeIds: meta.rootNodeIds,
      totalItems: meta.totalItems,
      batch,
    });
  } catch (error) {
    // The failures here come from the storage read stream and the stream-json
    // parser (external libraries), or from `heartbeat` (Temporal SDK). Return
    // them as an Err (a CancelledFailure passes through unchanged) so the
    // activity entrypoint reports the failure at the boundary, per the
    // temporal-activity-failure-boundary contract.
    return new Err(normalizeError(error));
  } finally {
    // Tear everything down so the underlying TLS socket is released back to
    // the agent pool, mirroring the `pipeline()`-based cleanup.
    readStream.destroy();
    jsonParser.destroy();
    ignore.destroy();
    pick.destroy();
    streamArray.destroy();
  }
}
