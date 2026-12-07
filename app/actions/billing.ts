"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { isPremium } from "@/lib/plans";
import { getPlanByKey } from "@/lib/plans-catalog";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function simulateCheckoutAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const planKey = text(formData, "planKey").trim();

  if (!planKey) {
    return { ok: false, message: "Plano não informado." };
  }

  const plan = await getPlanByKey(planKey);
  if (!plan || !plan.isActive) {
    return { ok: false, message: "Plano não disponível." };
  }

  let accountTypes: string[] = [];
  try {
    accountTypes = JSON.parse(plan.accountTypes) as string[];
  } catch {
    accountTypes = [];
  }
  if (!Array.isArray(accountTypes) || !accountTypes.includes(user.accountType)) {
    return { ok: false, message: "Este plano não está disponível para o seu tipo de conta." };
  }

  if (plan.priceOnRequest) {
    return {
      ok: false,
      message: "Planos sob consulta são negociados diretamente com a equipe NEXA.",
    };
  }

  const grantsPremium =
    plan.key.toLowerCase().endsWith("_premium") ||
    plan.name.toLowerCase().includes("premium");

  await prisma.$transaction(async (tx) => {
    // Cancel any previous active subscription for this account before creating
    // a new one, so the state stays consistent in the simulation.
    await tx.subscription.updateMany({
      where: { userId: user.id, status: "ACTIVE" },
      data: { status: "CANCELED", canceledAt: new Date() },
    });

    await tx.subscription.create({
      data: {
        userId: user.id,
        planId: plan.id,
        status: "ACTIVE",
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        provider: "SIMULATED",
        providerSubscriptionId: `sim_${user.id}_${Date.now()}`,
        providerCustomerId: `sim_customer_${user.id}`,
      },
    });

    await tx.user.update({
      where: { id: user.id },
      data: {
        plan: grantsPremium ? "PREMIUM" : user.plan,
        premiumGrantedAt: grantsPremium ? new Date() : user.premiumGrantedAt,
      },
    });
  });

  await recordAudit({
    actorId: user.id,
    action: "billing.subscription.simulated",
    targetType: "Subscription",
    targetId: plan.key,
    metadata: { planKey: plan.key, grantsPremium, priceCents: plan.priceCents },
  });

  revalidatePath("/premium");
  revalidatePath("/planos");
  revalidatePath("/nexa-ai");
  revalidatePath("/nexa-ai/uso");

  return {
    ok: true,
    message: grantsPremium
      ? "Assinatura simulada ativada. Sua conta agora é Premium."
      : `Assinatura simulada ativada: ${plan.name}.`,
  };
}

export async function cancelSubscriptionFormAction(formData: FormData): Promise<void> {
  await cancelSubscriptionAction(emptyActionState, formData);
}

export async function cancelSubscriptionAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const subscriptionId = text(formData, "subscriptionId").trim();

  if (!subscriptionId) {
    return { ok: false, message: "Assinatura não informada." };
  }

  const subscription = await prisma.subscription.findFirst({
    where: { id: subscriptionId, userId: user.id },
    include: { plan: true },
  });

  if (!subscription || subscription.status !== "ACTIVE") {
    return { ok: false, message: "Assinatura não encontrada ou já cancelada." };
  }

  const wasPremium =
    subscription.plan.key.toLowerCase().endsWith("_premium") ||
    subscription.plan.name.toLowerCase().includes("premium");

  await prisma.$transaction([
    prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: "CANCELED", canceledAt: new Date() },
    }),
    ...(wasPremium
      ? [
          prisma.user.update({
            where: { id: user.id },
            data: { plan: "FREE", premiumGrantedAt: null },
          }),
        ]
      : []),
  ]);

  await recordAudit({
    actorId: user.id,
    action: "billing.subscription.canceled",
    targetType: "Subscription",
    targetId: subscription.id,
    metadata: { planKey: subscription.plan.key },
  });

  revalidatePath("/premium");
  revalidatePath("/planos");

  return { ok: true, message: "Assinatura cancelada (simulação)." };
}
