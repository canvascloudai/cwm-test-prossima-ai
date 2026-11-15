import type { RegionType } from "@app/types/region";
import { assertNeverAndIgnore } from "@app/types/shared/utils/assert_never";
import { useLingui } from "@lingui/react/macro";
import type { FlagSize } from "@uday-tt/sparkle";
import { FlagIcon } from "@uday-tt/sparkle";

interface RegionalFlagProps {
  region: RegionType;
  size?: FlagSize;
}

export function RegionalFlag({ region, size = "xs" }: RegionalFlagProps) {
  const { t } = useLingui();

  switch (region) {
    case "europe-west1":
      return (
        <FlagIcon
          code="EU"
          size={size}
          label={t({ message: "EU", context: "European Union" })}
        />
      );
    case "us-central1":
      return null;
    case "ap-southeast-2":
      return null;
    default:
      assertNeverAndIgnore(region);
      return null;
  }
}
