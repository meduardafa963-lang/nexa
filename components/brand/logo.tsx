import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Brand mark generated from `LOGO.jpeg` (public/brand/nexa-mark.png). The
 * artwork already carries its own light background, so the tile keeps the same
 * appearance on light and dark surfaces.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[0.5rem] bg-[#f7f2fe] ring-1 ring-black/5",
        className,
      )}
    >
      <Image
        src="/brand/nexa-mark.png"
        alt=""
        width={64}
        height={64}
        className="size-full object-cover"
      />
    </span>
  );
}

export function Logo({
  href = "/",
  className,
  compact = false,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 rounded-md", className)}
      aria-label="NEXA — página inicial"
    >
      <LogoMark />
      {compact ? null : (
        <span className="text-[15px] font-semibold tracking-[0.22em] text-ink">NEXA</span>
      )}
    </Link>
  );
}
