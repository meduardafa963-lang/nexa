"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Submit button for destructive actions. The confirmation runs before the
 * request; the server action re-checks authorization regardless.
 */
export function ConfirmSubmit({
  action,
  hidden,
  children,
  message,
  className,
}: {
  action: (formData: FormData) => Promise<void>;
  hidden: Record<string, string>;
  children: ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <form
      action={action}
      className="inline"
      onSubmit={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {Object.entries(hidden).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
      <button
        type="submit"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] text-ink-faint transition-colors hover:bg-danger/10 hover:text-danger",
          className,
        )}
      >
        {children}
      </button>
    </form>
  );
}
