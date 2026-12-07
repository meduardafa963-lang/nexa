/**\n * NEXA plan helpers. The platform ships with a single free tier by default;\n * Premium is a higher tier whose value is granted by the payment provider once\n * it is integrated (Phase 6). No price is defined here — this module only\n * exposes the shape of the separation so limits can be configured per plan.\n */

export const PLAN_FREE = "FREE";
export const PLAN_PREMIUM = "PREMIUM";

export type Plan = typeof PLAN_FREE | typeof PLAN_PREMIUM;

export function isPremium(plan: string | null | undefined): boolean {
  return plan === PLAN_PREMIUM;
}

/** Formats a price stored in cents as a pt-BR currency string. */
export function formatPriceCents(cents: number, currency = "BRL"): string {
  const value = cents / 100;
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(value);
  } catch {
    return `R$ ${value.toFixed(2).replace(".", ",")}`;
  }
}

/** Resolves the effective daily AI message cap for a given plan. */
export function resolveAiDailyLimit(
  plan: string | null | undefined,
  freeLimit: number,
  premiumLimit: number,
): number {
  return isPremium(plan) ? premiumLimit : freeLimit;
}
