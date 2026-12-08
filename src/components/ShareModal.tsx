import { useEffect, useRef, useState } from "preact/hooks";
import { Check, Copy, ExternalLink, MessageCircle, Share2, X } from "lucide-preact";
import {
  SharePayload,
  buildWhatsAppShareUrl,
  canNativeShare,
  copyToClipboard,
  shareNative,
} from "@/helpers/share";
import styles from "./ShareModal.module.css";

const FOCUSABLE =
  'button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';

const COPY_FEEDBACK_MS = 2000;

interface ShareModalProps {
  payload: SharePayload;
  movieTitle: string;
  mediaLabel?: string;
  onClose: () => void;
}

export function ShareModal({ payload, movieTitle, mediaLabel, onClose }: ShareModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const nativeShareAvailable = canNativeShare();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      if (timerRef.current !== undefined) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    focusable?.[0]?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const nodes = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (nodes.length === 0) return;

        const first = nodes[0];
        const last = nodes[nodes.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(payload.url);
    setCopyState(ok ? "copied" : "error");
    if (timerRef.current !== undefined) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => setCopyState("idle"), COPY_FEEDBACK_MS);
  };

  const handleNativeShare = async () => {
    const result = await shareNative(payload);
    if (result === "shared") onClose();
  };

  return (
    <div
      class={styles.backdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        class={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
      >
        <header class={styles.header}>
          <div class={styles.headerCopy}>
            {mediaLabel && <span class={styles.eyebrow}>{mediaLabel}</span>}
            <h2 id="share-modal-title" class={styles.title}>
              Compartir {movieTitle}
            </h2>
          </div>
          <button
            type="button"
            class={styles.close}
            onClick={onClose}
            aria-label="Cerrar opciones para compartir"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <p class={styles.previewText}>{payload.text}</p>

        <div class={styles.linkBox}>
          <span class={styles.urlText} title={payload.url}>
            {payload.url}
          </span>
          <button type="button" class={styles.copyButton} onClick={handleCopy}>
            {copyState === "copied" ? (
              <>
                <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                ¡Copiado!
              </>
            ) : (
              <>
                <Copy size={15} strokeWidth={2} aria-hidden="true" />
                Copiar enlace
              </>
            )}
          </button>
        </div>

        <div class={styles.channels}>
          <a
            href={buildWhatsAppShareUrl(payload)}
            target="_blank"
            rel="noopener noreferrer"
            class={styles.channelRow}
            onClick={onClose}
          >
            <span class={styles.channelMain}>
              <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
              <span>Enviar por WhatsApp</span>
            </span>
            <ExternalLink size={16} class={styles.channelMeta} aria-hidden="true" />
          </a>

          {nativeShareAvailable && (
            <button type="button" class={styles.channelRow} onClick={handleNativeShare}>
              <span class={styles.channelMain}>
                <Share2 size={18} strokeWidth={2} aria-hidden="true" />
                <span>Más opciones del sistema</span>
              </span>
            </button>
          )}
        </div>

        <p class="sr-only" role="status" aria-live="polite">
          {copyState === "copied"
            ? "Enlace copiado al portapapeles"
            : copyState === "error"
              ? "No pudimos copiar el enlace"
              : ""}
        </p>
      </div>
    </div>
  );
}
