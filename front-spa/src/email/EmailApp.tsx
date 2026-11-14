import { I18nProvider } from "@lingui/react";
import { ErrorBoundary } from "@uday-tt/front/components/error_boundary/ErrorBoundary";
import { GlobalErrorFallback } from "@uday-tt/front/components/error_boundary/GlobalErrorFallback";
import { ValidationPage } from "@uday-tt/front/components/pages/email/ValidationPage";
import { CellProvider } from "@uday-tt/front/lib/auth/CellContext";
import { i18n } from "@uday-tt/front/lib/i18n/i18n";

export default function EmailApp() {
  return (
    <CellProvider>
      <I18nProvider i18n={i18n}>
        <ErrorBoundary fallback={<GlobalErrorFallback />}>
          <ValidationPage />
        </ErrorBoundary>
      </I18nProvider>
    </CellProvider>
  );
}
