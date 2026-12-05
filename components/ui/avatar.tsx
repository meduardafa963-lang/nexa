import { cn, initials } from "@/lib/utils";

const sizes = {
  sm: "size-8 text-[11px]",
  md: "size-10 text-[13px]",
  lg: "size-16 text-lg",
  xl: "size-20 text-xl",
} as const;

const tones = [
  "bg-[#e9e4fb] text-[#4a3f8f] dark:bg-[#2c2349] dark:text-[#cfc4ff]",
  "bg-[#e3effa] text-[#1c5488] dark:bg-[#1b2f45] dark:text-[#a8cdf0]",
  "bg-[#f4e6f7] text-[#8a3fa4] dark:bg-[#372243] dark:text-[#e3b6f0]",
  "bg-[#e6f2ec] text-[#206b52] dark:bg-[#1b3530] dark:text-[#9ed8c3]",
] as const;

function toneFor(name: string): string {
  let hash = 0;
  for (const char of name) {
    hash = (hash * 31 + char.codePointAt(0)!) % 997;
  }
  return tones[hash % tones.length] ?? tones[0];
}

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-[0.02em]",
        sizes[size],
        toneFor(name),
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
