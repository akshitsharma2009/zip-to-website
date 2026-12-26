import { createFileRoute } from "@tanstack/react-router";
import SongSearchPage from "@/components/envoke/SongSearchPage";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search songs — Envoke" },
      { name: "description", content: "Find a song on Envoke and open its song page." },
      { property: "og:title", content: "Search songs — Envoke" },
      { property: "og:description", content: "Find a song on Envoke and open its song page." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SongSearchPage,
});