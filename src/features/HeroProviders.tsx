import { ProviderWithType } from "@/shared/types";
import { useWatchProviders } from "@/hooks/useWatchProviders";
import { isStreamProvider } from "@/hooks/useProvidersMap";
import { formatProviderName } from "@/helpers/utils";
import styles from "./HeroProviders.module.css";
import { Cast } from "lucide-preact";

interface HeroProvidersProps {
  type?: string;
  id?: number;
  title?: string;
  providers?: ProviderWithType[];
}

export function HeroProviders({ type, id, title, providers }: HeroProvidersProps) {
  // Prefer providers embedded by the server (home payload); only fall back to a
  // network call when they are absent (e.g. detail-page usage elsewhere).
  const { data, loading, error } = useWatchProviders(
    providers && providers.length > 0 ? undefined : type,
    providers && providers.length > 0 ? undefined : id,
    providers && providers.length > 0 ? undefined : title,
  );

  if (error) return null;

  const embedded = (providers ?? []).filter(isStreamProvider);
  const fetched = data?.providers.filter(isStreamProvider) ?? [];
  const stream = embedded.length > 0 ? embedded : fetched;

  if (loading && stream.length === 0) {
    return (
      <p class={styles.line} aria-hidden="true">
        <span class={styles.label}>Disponible en</span>
        <span class={styles.loadingDots} />
      </p>
    );
  }

  if (stream.length === 0) return null;

  return (
    <div class={styles.line}>
      <span class={styles.label}>
        <Cast size={14} strokeWidth={2} aria-hidden="true" />
        Donde ver
      </span>
      <span class={styles.logos}>
        {stream.slice(0, 4).map((provider) => {
          const displayName = formatProviderName(provider.providerName);
          return (
            <span
              class={styles.chip}
              key={provider.providerId}
              title={displayName}
              aria-label={`Disponible en ${displayName}`}
            >
              <img
                src={`https://image.tmdb.org/t/p/w92${provider.logoPath}`}
                alt=""
                class={styles.logo}
                loading="lazy"
                decoding="async"
              />
              <span class={styles.name}>{displayName}</span>
            </span>
          );
        })}
      </span>
    </div>
  );
}
