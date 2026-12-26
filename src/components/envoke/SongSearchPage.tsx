import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components/envoke/ui/Button";
import { Input } from "@/components/envoke/ui/Input";

interface SongSearchResult {
  mbid: string;
  title: string;
  artist: string;
  year: number | null;
}

type SearchState = "idle" | "loading" | "results" | "empty" | "error";

export default function SongSearchPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [searchState, setSearchState] = useState<SearchState>("idle");
  const [results, setResults] = useState<SongSearchResult[]>([]);
  const [addingMbid, setAddingMbid] = useState<string | null>(null);
  const [addError, setAddError] = useState<{ mbid: string; message: string } | null>(null);

  const searchSongs = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery || searchState === "loading") return;

    setSearchState("loading");
    setResults([]);
    setAddError(null);

    try {
      const response = await fetch("/api/public/songs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "search", query: trimmedQuery }),
      });
      if (!response.ok) throw new Error("Song search failed");

      const payload: unknown = await response.json();
      const songs = parseSearchResults(payload);
      setResults(songs.slice(0, 10));
      setSearchState(songs.length > 0 ? "results" : "empty");
    } catch {
      setSearchState("error");
    }
  };

  const openSong = async (song: SongSearchResult) => {
    if (addingMbid !== null) return;
    setAddingMbid(song.mbid);
    setAddError(null);

    try {
      const response = await fetch("/api/public/songs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add", mbid: song.mbid }),
      });
      if (!response.ok) throw new Error("Song could not be added");

      const payload: unknown = await response.json();
      if (!isRecord(payload) || !isRecord(payload["song"]) || typeof payload["song"]["id"] !== "string") {
        throw new Error("Song response was invalid");
      }

      await navigate({ to: "/songs/$id", params: { id: payload["song"]["id"] } });
    } catch {
      setAddError({
        mbid: song.mbid,
        message: "Could not open this song. Please try again shortly.",
      });
    } finally {
      setAddingMbid(null);
    }
  };

  return (
    <main className="min-h-screen bg-ink px-6 py-14 text-cream sm:py-20">
      <section className="mx-auto w-full max-w-2xl">
        <p className="font-serif text-sm italic text-meta-light">Every song remembers something.</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-cream sm:text-5xl">
          Find a song
        </h1>
        <p className="mt-3 text-sm text-meta-light sm:text-base">
          Search by song title or artist to open a song page.
        </p>

        <form onSubmit={searchSongs} className="mt-8 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Input
            label="Song or artist"
            name="query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try a song title or artist"
            autoComplete="off"
            required
          />
          <Button type="submit" size="lg" disabled={searchState === "loading" || !query.trim()}>
            {searchState === "loading" ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="mr-2 h-5 w-5" aria-hidden="true" />
            )}
            Search songs
          </Button>
        </form>

        <section className="mt-10" aria-live="polite" aria-busy={searchState === "loading"}>
          {searchState === "loading" && (
            <p className="flex items-center gap-3 py-5 text-sm text-meta-light">
              <Loader2 className="h-5 w-5 animate-spin text-brass" aria-hidden="true" />
              Searching songs…
            </p>
          )}

          {searchState === "error" && (
            <p className="rounded-btn border border-error/20 bg-error/5 px-4 py-3 text-sm text-error">
              Search is temporarily unavailable, try again shortly.
            </p>
          )}

          {searchState === "empty" && (
            <p className="py-5 font-serif text-xl text-meta-light">No songs found</p>
          )}

          {searchState === "idle" && (
            <p className="py-5 text-sm text-meta-light/70">Search for a song or artist to get started.</p>
          )}

          {searchState === "results" && (
            <ol aria-label="Search results" className="divide-y divide-cream/10 border-y border-cream/10">
              {results.map((song) => (
                <li key={song.mbid}>
                  <button
                    type="button"
                    onClick={() => void openSong(song)}
                    disabled={addingMbid !== null}
                    aria-label={`Open ${song.title} by ${song.artist}`}
                    className="flex min-h-20 w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:bg-panel/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass/50 disabled:cursor-wait disabled:opacity-70"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-serif text-lg font-medium text-cream sm:text-xl">
                        {song.title}
                      </span>
                      <span className="mt-1 block truncate text-sm text-meta-light">
                        {song.artist}
                        {song.year !== null && <span> · {song.year}</span>}
                      </span>
                    </span>
                    {addingMbid === song.mbid ? (
                      <span className="flex shrink-0 items-center gap-2 text-sm text-meta-light">
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        Opening…
                      </span>
                    ) : (
                      <span className="shrink-0 text-sm font-medium text-brass">Open</span>
                    )}
                  </button>
                  {addError?.mbid === song.mbid && (
                    <p role="alert" className="pb-4 text-sm text-error">
                      {addError.message}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      </section>
    </main>
  );
}

function parseSearchResults(payload: unknown): SongSearchResult[] {
  if (!isRecord(payload) || !Array.isArray(payload["results"])) {
    throw new Error("Song search response was invalid");
  }

  const songs: SongSearchResult[] = [];
  for (const result of payload["results"]) {
    if (
      !isRecord(result) ||
      typeof result["mbid"] !== "string" ||
      typeof result["title"] !== "string" ||
      typeof result["artist"] !== "string" ||
      (result["year"] !== null && typeof result["year"] !== "number")
    ) {
      throw new Error("Song search response was invalid");
    }
    songs.push({
      mbid: result["mbid"],
      title: result["title"],
      artist: result["artist"],
      year: result["year"],
    });
  }
  return songs;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}