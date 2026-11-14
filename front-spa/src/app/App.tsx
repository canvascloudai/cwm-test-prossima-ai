import { SpaRouterRoot } from "@spa/app/components/SpaRouterRoot";
import { AppReadyProvider } from "@spa/app/contexts/AppReadyContext";
import { routes } from "@spa/app/routes";
import { PostHogTracker } from "@uday-tt/front/components/app/PostHogTracker";
import { CellProvider } from "@uday-tt/front/lib/auth/CellContext";
import { FetcherProvider } from "@uday-tt/front/lib/swr/FetcherContext";
import { fetcher, fetcherWithBody } from "@uday-tt/front/lib/swr/fetcher";
import { createBrowserRouter } from "react-router-dom";

const router = createBrowserRouter(routes, {
  basename: import.meta.env?.VITE_BASE_PATH ?? "",
});

export default function App() {
  return (
    <AppReadyProvider>
      <CellProvider>
        <FetcherProvider fetcher={fetcher} fetcherWithBody={fetcherWithBody}>
          <PostHogTracker authenticated>
            <SpaRouterRoot router={router} />
          </PostHogTracker>
        </FetcherProvider>
      </CellProvider>
    </AppReadyProvider>
  );
}
