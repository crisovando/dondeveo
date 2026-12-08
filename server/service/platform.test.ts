import { afterEach, describe, expect, it, vi } from "vitest";
import { getPlatformContent } from "./platform";

const oneMovie = {
  id: 603,
  title: "The Matrix",
  media_type: "movie",
  vote_average: 8.2,
  vote_count: 25000,
};

const oneTv = {
  id: 1396,
  name: "Breaking Bad",
  media_type: "tv",
  vote_average: 8.9,
  vote_count: 14000,
};

const stub = () => {
  const calls: string[] = [];

  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push(raw);

    const path = new URL(raw).pathname.replace(/\/{2,}/g, "/");
    const results = path.endsWith("/discover/tv")
      ? [oneTv]
      : path.endsWith("/discover/movie")
        ? [oneMovie]
        : [];

    return new Response(
      JSON.stringify({ results, total_results: results.length, total_pages: 1 }),
      {
        status: 200,
        headers: { "content-type": "application/json" },
      },
    );
  });

  return calls;
};

const discoverCalls = (calls: string[]) => calls.filter((call) => call.includes("/discover/"));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("getPlatformContent", () => {
  it("only pages through titles enough people have voted on", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls = stub();

    await getPlatformContent(8, 1);

    const discover = discoverCalls(calls);
    expect(discover).toHaveLength(2);
    for (const call of discover) {
      expect(Number(new URL(call).searchParams.get("vote_count.gte"))).toBeGreaterThan(0);
    }
  });

  it("keeps asking for AR flatrate availability on the requested provider and page", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls = stub();

    await getPlatformContent(8, 3);

    for (const call of discoverCalls(calls)) {
      const params = new URL(call).searchParams;
      expect(params.get("watch_region")).toBe("AR");
      expect(params.get("with_watch_monetization_types")).toBe("flatrate");
      expect(params.get("with_watch_providers")).toBe("8");
      expect(params.get("page")).toBe("3");
    }
  });
});
