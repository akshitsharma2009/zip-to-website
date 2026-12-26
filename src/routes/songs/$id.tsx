import { queryOptions } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

function songQueryOptions(songId: string) {
  return queryOptions({
    queryKey: ["songs", songId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("songs")
        .select("id, title, artist, year")
        .eq("id", songId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}

export const Route = createFileRoute("/songs/$id")({
  loader: async ({ context, params }) => {
    const song = await context.queryClient.ensureQueryData(songQueryOptions(params.id));
    if (!song) throw notFound();
    return song;
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} — Envoke` : "Song — Envoke";
    const description = loaderData
      ? `${loaderData.title} by ${loaderData.artist} on Envoke.`
      : "A song page on Envoke.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "robots", content: loaderData ? "index,follow" : "noindex" },
      ],
    };
  },
  errorComponent: SongLoadError,
  notFoundComponent: SongNotFound,
  component: SongPage,
});

function SongPage() {
  const song = Route.useLoaderData();

  return (
    <main className="min-h-screen bg-ink px-6 py-12 text-cream sm:py-16">
      <article className="mx-auto w-full max-w-3xl">
        <Link
          to="/search"
          className="inline-flex min-h-11 items-center gap-2 rounded-btn text-sm font-medium text-meta-light transition-colors hover:text-cream"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to search
        </Link>
        <header className="mt-12">
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-cream sm:text-6xl">
            {song.title}
          </h1>
          <p className="mt-4 font-serif text-2xl text-meta-light sm:text-3xl">{song.artist}</p>
          {song.year !== null && (
            <p className="mt-3 text-sm text-meta-light">{song.year}</p>
          )}
        </header>
      </article>
    </main>
  );
}

function SongNotFound() {
  return (
    <main className="min-h-screen bg-ink px-6 py-16 text-cream">
      <section className="mx-auto w-full max-w-3xl">
        <h1 className="font-serif text-3xl font-semibold">Song not found</h1>
        <Link to="/search" className="mt-6 inline-flex min-h-11 items-center text-sm text-brass hover:text-brass-hover">
          Back to song search
        </Link>
      </section>
    </main>
  );
}

function SongLoadError({ reset }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-ink px-6 py-16 text-cream">
      <section className="mx-auto w-full max-w-3xl">
        <h1 className="font-serif text-3xl font-semibold">This song could not be loaded</h1>
        <button
          type="button"
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 inline-flex min-h-11 items-center rounded-btn bg-panel px-4 text-sm font-medium text-cream hover:bg-panel/70"
        >
          Try again
        </button>
      </section>
    </main>
  );
}