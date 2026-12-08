import { afterEach, describe, expect, it, vi } from "vitest";
import { explore } from "./explore";

const oneMovie = {
  id: 129,
  title: "Spirited Away",
  media_type: "movie",
  vote_average: 8.5,
  vote_count: 19000,
  release_date: "2001-07-20",
};

const stub = () => {
  const calls: string[] = [];

  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push(raw);

    const path = new URL(raw).pathname.replace(/\/{2,}/g, "/");
    const results = path.endsWith("/discover/movie") ? [oneMovie] : [];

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

const discoverParams = (calls: string[]) => {
  const call = calls.find((entry) => entry.includes("/discover/"));
  expect(call).toBeDefined();
  return new URL(call!).searchParams;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("explore", () => {
  it("never offers titles that have not come out yet", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls = stub();

    await explore("infantil", { order: "recent" }, 1);

    expect(discoverParams(calls).get("primary_release_date.lte")).toBe(
      new Date().toISOString().slice(0, 10),
    );
  });

  it("keeps the year ceiling when one is asked for", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const calls = stub();

    await explore("infantil", { order: "popular", toYear: 1999 }, 1);

    expect(discoverParams(calls).get("primary_release_date.lte")).toBe("1999-12-31");
  });
});
