import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sounds")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Ambiance — Flow" },
      { name: "description", content: "Bruit blanc, pluie, café et ondes alpha pour se concentrer." },
      { property: "og:title", content: "Ambiance — Flow" },
      { property: "og:description", content: "Ambiances sonores de concentration." },
    ],
  }),
  component: () => null,
});

