import { ArrowRight, LegacyButton as Button } from "@uday-tt/sparkle";
import { useOpenUdayTarget } from "@marketing/hooks/useOpenUdayTarget";
import { TRACKING_AREAS, withTracking } from "@marketing/lib/tracking";

interface OpenUdayButtonProps {
  variant?: "highlight" | "outline";
  size?: "sm" | "md";
  trackingArea?: string;
  trackingObject?: string;
  showWelcome?: boolean;
}

export function OpenUdayButton({
  variant = "highlight",
  size = "sm",
  trackingArea = TRACKING_AREAS.NAVIGATION,
  trackingObject = "open_uday",
  showWelcome = false,
}: OpenUdayButtonProps) {
  const { hasSession, user, isLoading, isAuthenticated, target } =
    useOpenUdayTarget();

  if (!hasSession) {
    return null;
  }

  if (isLoading) {
    return (
      <Button
        variant={variant}
        size={size}
        label="Open Uday"
        disabled
        isLoading
      />
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const button = (
    <Button
      variant={variant}
      size={size}
      label="Open Uday"
      icon={ArrowRight}
      onClick={withTracking(trackingArea, trackingObject, () => {
        window.location.href = target;
      })}
    />
  );

  if (!showWelcome) {
    return button;
  }

  const firstName = user?.firstName ?? "there";

  return (
    <div className="flex flex-col items-center gap-3">
      {button}
      <p className="text-sm text-muted-foreground">
        Welcome back, {firstName}! Continue where you left off.
      </p>
    </div>
  );
}
