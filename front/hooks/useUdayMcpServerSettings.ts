import { useSendApiErrorNotification } from "@app/hooks/useNotification";
import type { UdayMcpServerSettings } from "@app/lib/api/mcp_server/uday_mcp_server_settings";
import { getUdayMcpServerSettingsFromMetadata } from "@app/lib/api/mcp_server/uday_mcp_server_settings";
import { clientFetch } from "@app/lib/egress/client";
import { getErrorFromResponse } from "@app/lib/swr/swr";
import { useAuthContext } from "@app/lib/swr/workspaces";
import type { LightWorkspaceType } from "@app/types/user";
import { useLingui } from "@lingui/react/macro";
import { useEffect, useState } from "react";

interface UseUdayMcpServerSettingsProps {
  owner: LightWorkspaceType;
}

export function useUdayMcpServerSettings({
  owner,
}: UseUdayMcpServerSettingsProps) {
  const { t } = useLingui();
  const sendApiErrorNotification = useSendApiErrorNotification();
  const { mutateAuthContext } = useAuthContext({ workspaceId: owner.sId });
  const [settings, setSettings] = useState<UdayMcpServerSettings>(() =>
    getUdayMcpServerSettingsFromMetadata(owner.metadata)
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setSettings(getUdayMcpServerSettingsFromMetadata(owner.metadata));
  }, [owner.metadata]);

  const saveSettings = async (
    nextSettings: UdayMcpServerSettings
  ): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await clientFetch(`/api/w/${owner.sId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          udayMcpServerSettings: nextSettings,
        }),
      });

      if (!res.ok) {
        throw await getErrorFromResponse(res);
      }

      setSettings(nextSettings);
      // Revalidation is best-effort; failure does not mean the save failed.
      await mutateAuthContext().catch(() => {
        // Non-critical — settings will sync on next navigation.
      });
      return true;
    } catch (error) {
      sendApiErrorNotification({
        title: t`Failed to update the Uday MCP server settings`,
        error,
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return {
    settings,
    isSaving,
    saveSettings,
  };
}
