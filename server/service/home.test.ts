import { afterEach, describe, expect, it, vi } from "vitest";
import { buildHome } from "./home";

const stubFetch = () => {
  const calls: string[] = [];

  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push(url);

    const body = url.includes("/watch/providers/movie")
      ? {
          results: [
            {
              provider_id: 8,
              provider_name: "Netflix",
              logo_path: "/netflix.jpg",
              display_priority: 0,
            },
            {
              provider_id: 119,
              provider_name: "Amazon Prime Video",
              logo_path: "/prime.jpg",
              display_priority: 1,
            },
            {
              provider_id: 337,
              provider_name: "Disney Plus",
              logo_path: "/disney.jpg",
              display_priority: 3,
            },
          ],
        }
      : { results: [], total_results: 0, total_pages: 1 };

    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  });

  return calls;
};

const url = (call: string) => new URL(call);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("buildHome", () => {
  it("reaches TMDb through the fetch seam", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls = stubFetch();

    await buildHome();

    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((call) => call.startsWith("https://api.themoviedb.org/3/"))).toBe(true);
  });

  it("asks for every rail the home renders", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls = stubFetch();

    await buildHome();

    const paths = calls.map((call) => url(call).pathname.replace(/\/{2,}/g, "/"));
    expect(paths).toContain("/3/trending/all/day");
    expect(paths).toContain("/3/movie/top_rated");
    expect(paths).toContain("/3/tv/top_rated");
  });

  it("returns the full home payload", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    stubFetch();

    const home = await buildHome();

    expect(Object.keys(home).sort()).toEqual([
      "mostPopularAR",
      "newReleases",
      "platforms",
      "topAnime",
      "topRatedMovies",
      "topRatedTv",
      "trending",
    ]);
  });
});

const arProviders = [
  { provider_id: 8, provider_name: "Netflix", logo_path: "/netflix.jpg", display_priority: 0 },
  {
    provider_id: 119,
    provider_name: "Amazon Prime Video",
    logo_path: "/prime.jpg",
    display_priority: 1,
  },
  { provider_id: 337, provider_name: "Disney Plus", logo_path: "/disney.jpg", display_priority: 3 },
  { provider_id: 1899, provider_name: "HBO Max", logo_path: "/max.jpg", display_priority: 26 },
];

const movieAt = (id: number) => ({
  id,
  title: `Movie ${id}`,
  media_type: "movie",
  vote_average: 7,
});
const tvAt = (id: number) => ({ id, name: `Show ${id}`, media_type: "tv", vote_average: 7 });

const range = (start: number, count: number, mediaType: "movie" | "tv") =>
  Array.from({ length: count }, (_, offset) =>
    mediaType === "movie" ? movieAt(start + offset) : tvAt(start + offset),
  );

const stubOverlappingCatalogue = () => {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const parsed = new URL(raw);
    const path = parsed.pathname.replace(/\/{2,}/g, "/");
    const providers = parsed.searchParams.get("with_watch_providers");

    const json = (results: unknown[]) =>
      new Response(JSON.stringify({ results, total_results: results.length, total_pages: 1 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });

    if (path.endsWith("/watch/providers/movie")) return json(arProviders);
    if (path.endsWith("/trending/all/day")) return json(range(1, 10, "movie"));
    if (path.endsWith("/movie/top_rated") || path.endsWith("/tv/top_rated")) return json([]);

    if (providers && !providers.includes(",")) {
      const providerId = Number(providers);
      const mediaType = path.endsWith("/discover/tv") ? "tv" : "movie";
      const start = mediaType === "tv" ? providerId * 1000 + 500 : providerId * 1000;
      return json(range(providerId === 8 && mediaType === "movie" ? 1 : start, 30, mediaType));
    }

    return json([]);
  });
};

describe("platform rows", () => {
  it("fills every row even when earlier rails claimed the same titles", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    stubOverlappingCatalogue();

    const home = await buildHome();

    expect(home.platforms.map((platform) => platform.providerId)).toEqual([8, 119, 337, 1899]);
    for (const platform of home.platforms) {
      expect(platform.movies).toHaveLength(10);
      expect(platform.tv).toHaveLength(10);
    }
  });
});

const newReleasesCall = (calls: string[]) =>
  calls.find((call) => url(call).searchParams.has("primary_release_date.gte"));

describe("new releases rail", () => {
  it("asks for titles on any AR platform, not on all of them at once", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls = stubFetch();

    await buildHome();

    expect(url(newReleasesCall(calls)!).searchParams.get("with_watch_providers")).toBe("8|119|337");
  });

  it("stops at today and leaves out titles nobody has voted on", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls = stubFetch();

    await buildHome();

    const params = url(newReleasesCall(calls)!).searchParams;
    expect(params.get("primary_release_date.lte")).toBe(new Date().toISOString().slice(0, 10));
    expect(Number(params.get("vote_count.gte"))).toBeGreaterThan(0);
  });
});
