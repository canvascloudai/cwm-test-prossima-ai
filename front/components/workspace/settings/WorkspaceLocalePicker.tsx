import { GovernanceSettingRowLayout } from "@app/components/pages/workspace/governance/GovernanceSettingRowLayout";
import { useWorkspaceLocale } from "@app/hooks/useWorkspaceLocale";
import { LOCALE_LABELS, SUPPORTED_LOCALES } from "@app/types/locale";
import type { WorkspaceType } from "@app/types/user";
import { useLingui } from "@lingui/react/macro";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@uday-tt/sparkle";

interface WorkspaceLocalePickerProps {
  owner: WorkspaceType;
}

export function WorkspaceLocalePicker({ owner }: WorkspaceLocalePickerProps) {
  const { t } = useLingui();
  const { workspaceLocale, isChanging, doUpdateWorkspaceLocale } =
    useWorkspaceLocale({ owner });

  return (
    <GovernanceSettingRowLayout
      label={t`Language`}
      description={t`The default language of Uday for members who have not chosen their own`}
      action={
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              isSelect
              label={LOCALE_LABELS[workspaceLocale]}
              disabled={isChanging}
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={workspaceLocale}>
              {SUPPORTED_LOCALES.map((locale) => (
                <DropdownMenuRadioItem
                  key={locale}
                  value={locale}
                  label={LOCALE_LABELS[locale]}
                  onClick={() => void doUpdateWorkspaceLocale(locale)}
                />
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      }
    />
  );
}
