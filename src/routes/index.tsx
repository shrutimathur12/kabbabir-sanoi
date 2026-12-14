import { createFileRoute } from "@tanstack/react-router";
import { IridiumApp } from "@/components/iridium/IridiumApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Iridium — Precision Windows Executor" },
      {
        name: "description",
        content:
          "A precision-built Windows executor with a focused workspace, fast workflow, and uncompromising control.",
      },
      { property: "og:title", content: "Iridium — Precision Windows Executor" },
      {
        property: "og:description",
        content:
          "A precision-built Windows executor with a focused workspace, fast workflow, and uncompromising control.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IridiumApp,
});
