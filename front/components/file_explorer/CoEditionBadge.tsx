import { useLingui } from "@lingui/react/macro";
import { Chip, Tooltip } from "@uday-tt/sparkle";

/** Marks the rich Markdown editor as the Co-edition unstable alpha, enabled on Uday only. */
export function CoEditionBadge() {
  const { t } = useLingui();
  return (
    <Tooltip
      tooltipTriggerAsChild
      label={t`This editor for Markdown files is an unstable alpha from the Co-edition initiative. It is only enabled on the Uday workspace while we build it.`}
      trigger={
        <span className="shrink-0">
          <Chip size="xs" color="info" label={t`Co-edition · Unstable alpha`} />
        </span>
      }
    />
  );
}
