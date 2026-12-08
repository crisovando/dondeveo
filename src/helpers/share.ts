import type { ProviderWithType } from "@/shared/types";
import { formatSpanishList, getStreamProviderNames } from "./utils";

export interface SharePayload {
  title: string;
  text: string;
  url: string;
}

interface BuildSharePayloadInput {
  id: number;
  mediaType: string;
  title: string;
  providers?: ProviderWithType[];
  origin?: string;
}

export type NativeShareResult = "shared" | "cancelled" | "failed";

export function buildSharePayload({
  id,
  mediaType,
  title,
  providers,
  origin,
}: BuildSharePayloadInput): SharePayload {
  const baseOrigin = origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  const url = `${baseOrigin}/detail/${mediaType}/${id}`;
  const providerNames = getStreamProviderNames(providers, 3);
  const text =
    providerNames.length > 0
      ? `Mirá dónde ver ${title} en Argentina (${formatSpanishList(providerNames)}).`
      : `Mirá dónde ver ${title} en Donde veo.`;

  return {
    title: `${title} — Donde veo`,
    text,
    url,
  };
}

export function canNativeShare(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

export function prefersNativeShare(): boolean {
  if (!canNativeShare() || typeof window === "undefined") return false;
  return Boolean(window.matchMedia?.("(pointer: coarse)").matches);
}

export async function shareNative(payload: SharePayload): Promise<NativeShareResult> {
  if (!canNativeShare()) return "failed";

  try {
    // Keep url separate from text so native sheets do not duplicate the link.
    await navigator.share({
      title: payload.title,
      text: payload.text,
      url: payload.url,
    });
    return "shared";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return "cancelled";
    }
    return "failed";
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand when Clipboard API rejects (e.g. non-secure context).
    }
  }

  if (typeof document === "undefined") return false;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

export function buildWhatsAppShareUrl(payload: SharePayload): string {
  return `https://wa.me/?text=${encodeURIComponent(`${payload.text}\n${payload.url}`)}`;
}
