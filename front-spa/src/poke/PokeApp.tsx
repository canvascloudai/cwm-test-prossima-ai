import { SpaRouterRoot } from "@spa/app/components/SpaRouterRoot";
import { AppReadyProvider } from "@spa/app/contexts/AppReadyContext";
import { routes } from "@spa/poke/routes";
import { CellProvider } from "@uday-tt/front/lib/auth/CellContext";
import { FetcherProvider } from "@uday-tt/front/lib/swr/FetcherContext";
import { fetcher, fetcherWithBody } from "@uday-tt/front/lib/swr/fetcher";
import { createBrowserRouter } from "react-router-dom";

const router = createBrowserRouter(routes, {
  basename: import.meta.env?.VITE_BASE_PATH ?? "",
});

export default function PokeApp() {
  return (
    <AppReadyProvider>
      <CellProvider>
        <FetcherProvider fetcher={fetcher} fetcherWithBody={fetcherWithBody}>
          <SpaRouterRoot router={router} />
        </FetcherProvider>
      </CellProvider>
    </AppReadyProvider>
  );
}
