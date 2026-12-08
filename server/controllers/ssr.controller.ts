import { Context } from "hono";
import { z } from "zod";
import { buildHome } from "../service/home";
import { getDetail } from "../service/detail";
import { getGenres } from "../service/genres";
import { formatSpanishList, getStreamProviderNames } from "../../src/helpers/utils";
import { renderDetailMetaHtml, renderHomeHtml, renderShellHtml } from "../../dist-ssr/render.js";

// Home content is trending-driven: 5 min shared cache with SWR for CDN misses.
const SSR_CACHE = "public, s-maxage=300, stale-while-revalidate=86400";
const DETAIL_META_CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";
const FALLBACK_CACHE = "public, s-maxage=60, stale-while-revalidate=86400";
const DEFAULT_OG_IMAGE = "https://dondeveo.vercel.app/og.png";

const detailParamSchema = z.object({
  type: z.enum(["movie", "tv"]),
  id: z.string().regex(/^\d+$/),
});

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

export async function getHomeSsr(c: Context) {
  try {
    const [home, genres] = await Promise.all([buildHome(), getGenres()]);
    const path = new URL(c.req.url).pathname;
    const html = renderHomeHtml({ path, data: home, genres: genres.genres });
    c.header("Cache-Control", SSR_CACHE);
    return c.html(html);
  } catch (error) {
    console.error("SSR home failed, falling back to SPA shell:", error);
    c.header("Cache-Control", FALLBACK_CACHE);
    return c.html(renderShellHtml());
  }
}

export async function getDetailSsr(c: Context) {
  const parsed = detailParamSchema.safeParse(c.req.param());
  if (!parsed.success) {
    c.header("Cache-Control", FALLBACK_CACHE);
    return c.html(renderShellHtml());
  }

  const { type, id } = parsed.data;

  try {
    const detail = await getDetail(`/${type}/${id}`, type);
    const requestUrl = new URL(c.req.url);
    const canonicalUrl = `${requestUrl.origin}/detail/${type}/${id}`;
    const year = detail.releaseDate?.slice(0, 4);
    const title = year ? `${detail.title} (${year}) — Donde veo` : `${detail.title} — Donde veo`;

    const providers = getStreamProviderNames(detail.providers, 3);
    const availability =
      providers.length > 0 ? `Disponible en ${formatSpanishList(providers)}.` : "";
    const overview = detail.overview?.trim() ?? "";
    const rawDescription =
      availability && overview
        ? `${availability} ${overview}`
        : availability || overview || `Consultá dónde ver ${detail.title} en Argentina.`;

    const image = detail.backdrop
      ? `https://image.tmdb.org/t/p/w780${detail.backdrop}`
      : detail.poster
        ? `https://image.tmdb.org/t/p/w500${detail.poster}`
        : DEFAULT_OG_IMAGE;

    const html = renderDetailMetaHtml({
      title,
      description: truncateText(rawDescription, 200),
      image,
      url: canonicalUrl,
      ogType: type === "tv" ? "video.tv_show" : "video.movie",
    });

    c.header("Cache-Control", DETAIL_META_CACHE);
    return c.html(html);
  } catch (error) {
    console.error("SSR detail meta failed, falling back to SPA shell:", error);
    c.header("Cache-Control", FALLBACK_CACHE);
    return c.html(renderShellHtml());
  }
}
