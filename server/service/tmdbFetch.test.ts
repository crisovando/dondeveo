import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchTMDB } from "./tmdbFetch";
import { search } from "./search";

const stubFetch = (calls: string[]) => {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    calls.push(input instanceof URL ? input.href : input instanceof Request ? input.url : input);

    return new Response(JSON.stringify({ results: [], total_results: 0 }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  });
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("fetchTMDB", () => {
  it("merges a query embedded in the path with the language param", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls: string[] = [];
    stubFetch(calls);

    await fetchTMDB("/search/multi?query=batman&page=1");

    const url = new URL(calls[0]);
    expect(url.pathname).toBe("/3/search/multi");
    expect(url.searchParams.get("query")).toBe("batman");
    expect(url.searchParams.get("page")).toBe("1");
    expect(url.searchParams.getAll("language")).toEqual(["es-AR"]);
  });
});

describe("search", () => {
  it("sends query and page as URL params to /search/multi", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls: string[] = [];
    stubFetch(calls);

    const result = await search("batman", 1);

    const url = new URL(calls[0]);
    expect(url.pathname).toBe("/3/search/multi");
    expect(url.searchParams.get("query")).toBe("batman");
    expect(url.searchParams.get("page")).toBe("1");
    expect(url.searchParams.get("language")).toBe("es-AR");
    expect(result).toEqual({ audiovisuals: [], page: 1, totalPages: 1, totalResults: 0 });
  });
});
