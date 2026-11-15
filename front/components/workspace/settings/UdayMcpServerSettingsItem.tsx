import { GovernanceSettingRowLayout } from "@app/components/pages/workspace/governance/GovernanceSettingRowLayout";
import { UdayMcpServerSettingsSheet } from "@app/components/workspace/UdayMcpServerSettingsSheet";
import { useUdayMcpServerSettings } from "@app/hooks/useUdayMcpServerSettings";
import type { WorkspaceType } from "@app/types/user";
import { useLingui } from "@lingui/react/macro";
import { Button, Settings01, SliderToggle } from "@uday-tt/sparkle";
import { useEffect, useState } from "react";

interface UdayMcpServerSettingsItemProps {
  owner: WorkspaceType;
}

export function UdayMcpServerSettingsItem({
  owner,
}: UdayMcpServerSettingsItemProps) {
  const { t } = useLingui();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { settings, isSaving, saveSettings } = useUdayMcpServerSettings({
    owner,
  });
  const isEnabled = !settings.disabled;

  useEffect(() => {
    if (settings.disabled) {
      setIsSheetOpen(false);
    }
  }, [settings.disabled]);

  const handleToggleEnabled = async () => {
    await saveSettings({
      ...settings,
      disabled: isEnabled,
    });
  };

  return (
    <>
      <GovernanceSettingRowLayout
        label={t`MCP server`}
        description={t`Whether external MCP clients can connect to this workspace`}
        action={
          <div className="flex shrink-0 items-center gap-2">
            {isEnabled && (
              <Button
                label={t`Manage`}
                size="xs"
                variant="outline"
                icon={Settings01}
                disabled={isSaving}
                onClick={() => setIsSheetOpen(true)}
              />
            )}
            <SliderToggle
              selected={isEnabled}
              disabled={isSaving}
              onClick={() => {
                void handleToggleEnabled();
              }}
            />
          </div>
        }
      />
      <UdayMcpServerSettingsSheet
        isOpen={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        settings={settings}
        isSaving={isSaving}
        onSave={saveSettings}
      />
    </>
  );
}
