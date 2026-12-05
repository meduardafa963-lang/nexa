"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";

const className =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink";

/** Copies the canonical post link. No external network call, no fake share. */
export function ShareButton({ postId, label = true }: { postId: string; label?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}/publicacao/${postId}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copie o link da publicação:", url);
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" onClick={copy} className={className} aria-live="polite">
      {copied ? (
        <Check className="size-4 text-success" aria-hidden />
      ) : (
        <Share2 className="size-4" aria-hidden />
      )}
      {label ? <span>{copied ? "Link copiado" : "Compartilhar"}</span> : null}
    </button>
  );
}
