import "server-only";

import { headers } from "next/headers";

import { prisma } from "@/lib/db";

type AuditInput = {
  actorId?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
};

/**
 * Append-only audit trail for security-relevant events. Never pass passwords or
 * raw session/reset tokens in `metadata`.
 */
export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    const headerList = await headers();
    const forwarded = headerList.get("x-forwarded-for") ?? "";
    const ip = forwarded.split(",")[0]?.trim() || headerList.get("x-real-ip") || null;

    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        targetType: input.targetType ?? null,
        targetId: input.targetId ?? null,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
        ip,
      },
    });
  } catch (error) {
    // Auditing must never break the user-facing flow, but it must be visible.
    console.error("[audit] failed to record event", input.action, error);
  }
}
