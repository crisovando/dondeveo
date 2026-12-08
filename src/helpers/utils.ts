import type { ProviderWithType } from "@/shared/types";

const BASE_PATH_IMG = "https://image.tmdb.org/t/p/";

const STREAM_PROVIDER_TYPES = new Set(["flatrate", "free", "ads"]);

const PROVIDER_DISPLAY_NAMES: Record<string, string> = {
  Netflix: "Netflix",
  "Amazon Prime Video": "Prime Video",
  "Disney Plus": "Disney+",
  Max: "Max",
  "Apple TV Plus": "Apple TV+",
  "HBO Max": "Max",
  Paramount: "Paramount+",
  "Paramount Plus": "Paramount+",
};

export function formatProviderName(providerName: string): string {
  return PROVIDER_DISPLAY_NAMES[providerName] ?? providerName;
}

export function getStreamProviderNames(providers?: ProviderWithType[], limit = 3): string[] {
  if (!providers || providers.length === 0) return [];
  const names = providers
    .filter((provider) => STREAM_PROVIDER_TYPES.has(provider.type))
    .map((provider) => formatProviderName(provider.providerName));
  return Array.from(new Set(names)).slice(0, limit);
}

export function formatSpanishList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} y ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

export function buildTmdbSrc(path: string | null, size: string) {
  return `${BASE_PATH_IMG}${size}${path || ""}`;
}

export function buildTmdbSrcSet(path: string, sizes: string[]) {
  return sizes.map((s) => `${BASE_PATH_IMG}${s}${path} ${s.replace("w", "")}w`).join(", ");
}

export function mediaTypeLabel(mediaType?: string): string {
  if (mediaType === "movie") return "Película";
  if (mediaType === "tv") return "Serie";
  return mediaType ?? "";
}

export function formatRuntime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function formatSeasonCount(count: number): string {
  return count === 1 ? "1 temporada" : `${count} temporadas`;
}

export const formatDate = (timestamp: number) => {
  const date = new Date(timestamp);

  return new Intl.DateTimeFormat("es-AR", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
    .format(date)
    .replace(".", "");
};
