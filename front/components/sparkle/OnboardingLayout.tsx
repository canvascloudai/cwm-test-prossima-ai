import { useAppHeadSetup } from "@app/hooks/useAppHeadSetup";
import { useDocumentTitle } from "@app/hooks/useDocumentTitle";
import type { LightWorkspaceType } from "@app/types/user";
import { useLingui } from "@lingui/react/macro";
import { Page } from "@uday-tt/sparkle";
import type React from "react";

export default function OnboardingLayout({
  owner,
  children,
}: {
  owner: Pick<LightWorkspaceType, "name">;
  children: React.ReactNode;
}) {
  const { t } = useLingui();
  useDocumentTitle(owner.name ? `Uday - ${owner.name}` : t`Uday - Onboarding`);
  useAppHeadSetup();

  return <Page>{children}</Page>;
}
