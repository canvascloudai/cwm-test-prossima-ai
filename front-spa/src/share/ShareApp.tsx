import { I18nProvider } from "@lingui/react";
import { RootRouterLayout } from "@spa/app/layouts/RootRouterLayout";
import { PostHogTracker } from "@uday-tt/front/components/app/PostHogTracker";
import { ErrorBoundary } from "@uday-tt/front/components/error_boundary/ErrorBoundary";
import { GlobalErrorFallback } from "@uday-tt/front/components/error_boundary/GlobalErrorFallback";
import { SharedFilePage } from "@uday-tt/front/components/pages/share/SharedFilePage";
import { SharedFramePage } from "@uday-tt/front/components/pages/share/SharedFramePage";
import { ShareOgPage } from "@uday-tt/front/components/pages/share/ShareOgPage";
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
        // Frame: /share/frame/:token
        {
          path: "/share/frame/:token",
          element: <SharedFramePage />,
        },
        // File: /share/file/:token (redirects to frame)
        {
          path: "/share/file/:token",
          element: <SharedFilePage />,
        },
        // OG card: /share/og/:wId, rendered by Gotenberg for og:image generation
        {
          path: "/share/og/:wId",
          element: <ShareOgPage />,
        },
      ],
    },
  ],
  {
    basename: import.meta.env?.VITE_BASE_PATH ?? "",
  }
);

export default function ShareApp() {
  return (
    <CellProvider>
      <FetcherProvider fetcher={fetcher} fetcherWithBody={fetcherWithBody}>
        <PostHogTracker>
          <I18nProvider i18n={i18n}>
            <ErrorBoundary fallback={<GlobalErrorFallback />}>
              <RouterProvider router={router} />
            </ErrorBoundary>
          </I18nProvider>
        </PostHogTracker>
      </FetcherProvider>
    </CellProvider>
  );
}
