import "server-only";

import { prisma } from "@/lib/db";

export type PlanRecord = Awaited<ReturnType<typeof prisma.plan.findMany>>[number];

export async function listPlans(): Promise<PlanRecord[]> {
  return prisma.plan.findMany({
    where: { isActive: true },
    orderBy: [{ kind: "asc" }, { priceCents: "asc" }],
  });
}

export async function listPlansForAccountType(accountType: string): Promise<PlanRecord[]> {
  const all = await listPlans();
  return all.filter((plan) => {
    try {
      const types = JSON.parse(plan.accountTypes) as string[];
      return Array.isArray(types) && types.includes(accountType);
    } catch {
      return false;
    }
  });
}

export async function getPlanByKey(key: string): Promise<PlanRecord | null> {
  return prisma.plan.findUnique({ where: { key } });
}

export function parsePlanFeatures(plan: PlanRecord): string[] {
  try {
    const value = JSON.parse(plan.features);
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

export function parsePlanLimits(plan: PlanRecord): Record<string, unknown> {
  try {
    const value = JSON.parse(plan.limits);
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
