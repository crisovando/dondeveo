import { fetchTMDB } from "./tmdbFetch";
import { WatchProvidersResponse } from "../types/tmdb-discover";
import { ExploreProvider } from "../../src/shared/types";

const AR_STREAMING_PROVIDER_IDS: readonly number[] = [
  8, // Netflix
  119, // Amazon Prime Video
  337, // Disney Plus
  1899, // HBO Max
];

const providerListParams = new URLSearchParams({ watch_region: "AR" });

export const isStreamingPlatform = (providerId: number): boolean =>
  AR_STREAMING_PROVIDER_IDS.includes(providerId);

export async function resolveArStreamingProviders(): Promise<ExploreProvider[]> {
  const response = await fetchTMDB<WatchProvidersResponse>(
    "/watch/providers/movie",
    providerListParams,
  );

  return (response.results ?? [])
    .filter((provider) => isStreamingPlatform(provider.provider_id))
    .sort((a, b) => a.display_priority - b.display_priority)
    .map((provider) => ({
      providerId: provider.provider_id,
      providerName: provider.provider_name,
      logoPath: provider.logo_path ?? "",
    }));
}
