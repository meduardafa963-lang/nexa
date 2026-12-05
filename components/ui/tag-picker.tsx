"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export function TagPicker({
  name,
  options,
  selected,
  onChange,
  max,
  describedBy,
}: {
  name: string;
  options: readonly string[];
  selected: string[];
  onChange: (next: string[]) => void;
  max: number;
  describedBy?: string;
}) {
  function toggle(option: string) {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
      return;
    }
    if (selected.length >= max) return;
    onChange([...selected, option]);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-describedby={describedBy}>
        {options.map((option) => {
          const active = selected.includes(option);
          const disabled = !active && selected.length >= max;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => toggle(option)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors",
                active
                  ? "border-primary bg-primary-soft font-medium text-primary"
                  : "border-line-strong text-ink-soft hover:border-ink-faint hover:text-ink",
                disabled && "cursor-not-allowed opacity-40 hover:border-line-strong hover:text-ink-soft",
              )}
            >
              {active ? <Check className="size-3.5" aria-hidden /> : null}
              {option}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11.5px] text-ink-faint">
        {selected.length} de {max} selecionados
      </p>
      {selected.map((value) => (
        <input key={value} type="hidden" name={name} value={value} />
      ))}
    </div>
  );
}
