import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "../styles.css";
import { IridiumApp } from "@/components/iridium/IridiumApp";

const queryClient = new QueryClient();
const rootEl = document.getElementById("root");

if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <IridiumApp />
      </QueryClientProvider>
    </StrictMode>,
  );
}
