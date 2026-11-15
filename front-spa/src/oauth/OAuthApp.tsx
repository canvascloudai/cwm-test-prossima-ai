import { I18nProvider } from "@lingui/react";
import { RootRouterLayout } from "@spa/app/layouts/RootRouterLayout";
import { ErrorBoundary } from "@uday-tt/front/components/error_boundary/ErrorBoundary";
import { GlobalErrorFallback } from "@uday-tt/front/components/error_boundary/GlobalErrorFallback";
import { OAuthFinalizePage } from "@uday-tt/front/components/pages/oauth/OAuthFinalizePage";
import { OAuthSetupRedirectPage } from "@uday-tt/front/components/pages/oauth/OAuthSetupRedirectPage";
import { CellProvider } from "@uday-tt/front/lib/auth/CellContext";
import { i18n } from "@uday-tt/front/lib/i18n/i18n";
import { FetcherProvider } from "@uday-tt/front/lib/swr/FetcherContext";
import { fetcher, fetcherWithBody } from "@uday-tt/front/lib/swr/fetcher";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

const router = createBrowserRouter(
  [
    {
      element: <RootRouterLayout />,
      errorElement: <GlobalErrorFallback />,
      children: [
        // Setup: /w/:wId/oauth/:provider/setup
        {
          path: "/w/:wId/oauth/:provider/setup",
          element: <OAuthSetupRedirectPage />,
        },
        // Finalize: /oauth/:provider/finalize
        {
          path: "/oauth/:provider/finalize",
          element: <OAuthFinalizePage />,
        },
      ],
    },
  ],
  {
    basename: import.meta.env?.VITE_BASE_PATH ?? "",
  }
);

export default function OAuthApp() {
  return (
    <CellProvider>
      <FetcherProvider fetcher={fetcher} fetcherWithBody={fetcherWithBody}>
        <I18nProvider i18n={i18n}>
          <ErrorBoundary fallback={<GlobalErrorFallback />}>
            <RouterProvider router={router} />
          </ErrorBoundary>
        </I18nProvider>
      </FetcherProvider>
    </CellProvider>
  );
}
