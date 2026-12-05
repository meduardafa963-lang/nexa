"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { recordAudit } from "@/lib/auth/audit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

/** Allow the student to reach the dashboard without finishing the wizard. */
export async function skipOnboardingAction(): Promise<void> {
  const user = await requireUser();

  if (!user.onboardingCompletedAt) {
    await prisma.user.update({
      where: { id: user.id },
      data: { onboardingCompletedAt: new Date() },
    });
    await recordAudit({
      actorId: user.id,
      action: "onboarding.skipped",
      targetType: "User",
      targetId: user.id,
    });
  }

  revalidatePath("/inicio");
  redirect("/inicio");
}
