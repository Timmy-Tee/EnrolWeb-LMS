import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { initializeMsal } from "#config/msla-config";
import { AuthProvider } from "#auth/auth";
import { ToastProvider } from "#components/common/Toast";
import { toApiError } from "#lib/api";
import App from "./App";
import "./index.css";

async function start() {
  const msal = await initializeMsal(); // null in demo mode
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        // don't hammer the API for client errors (4xx); retry flaky network once
        retry: (count, err) => {
          const s = toApiError(err).status;
          return count < 1 && !(s && s >= 400 && s < 500);
        },
      },
    },
  });

  ReactDOM.createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <AuthProvider msal={msal}>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <App />
          </ToastProvider>
        </QueryClientProvider>
      </AuthProvider>
    </StrictMode>,
  );
}

start();
