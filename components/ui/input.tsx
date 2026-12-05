import type { InputHTMLAttributes } from "react";

import { controlClass } from "@/components/ui/field";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClass, className)} {...props} />;
}
