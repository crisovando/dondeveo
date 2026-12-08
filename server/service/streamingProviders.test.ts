import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveArStreamingProviders } from "./streamingProviders";

const arProviders = [
  { provider_id: 8, provider_name: "Netflix", logo_path: "/netflix.jpg", display_priority: 0 },
  {
    provider_id: 119,
    provider_name: "Amazon Prime Video",
    logo_path: "/prime.jpg",
    display_priority: 1,
  },
  { provider_id: 2285, provider_name: "JustWatch TV", logo_path: "/jw.jpg", display_priority: 2 },
  { provider_id: 337, provider_name: "Disney Plus", logo_path: "/disney.jpg", display_priority: 3 },
  {
    provider_id: 339,
    provider_name: "MovistarTV",
    logo_path: "/movistar.jpg",
    display_priority: 8,
  },
  { provider_id: 1899, provider_name: "HBO Max", logo_path: "/max.jpg", display_priority: 26 },
];

const stubProviders = () => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(JSON.stringify({ results: arProviders }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("resolveArStreamingProviders", () => {
  it("returns the four AR streaming platforms, HBO Max included", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    stubProviders();

    const providers = await resolveArStreamingProviders();

    expect(providers.map((provider) => provider.providerId)).toEqual([8, 119, 337, 1899]);
  });

  it("leaves out providers that are not part of the AR streaming catalogue", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    stubProviders();

    const ids = (await resolveArStreamingProviders()).map((provider) => provider.providerId);

    expect(ids).not.toContain(2285);
    expect(ids).not.toContain(339);
  });
});
