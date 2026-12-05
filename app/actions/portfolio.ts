"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { portfolioItemSchema } from "@/lib/validation/portfolio";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Portfolio entries are always scoped to the session user. */
export async function addPortfolioItemAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = portfolioItemSchema.safeParse({
    kind: text(formData, "kind"),
    title: text(formData, "title"),
    issuer: text(formData, "issuer"),
    completedAt: text(formData, "completedAt"),
    url: text(formData, "url"),
    description: text(formData, "description"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Confira o tipo, o título e os dados do item.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const count = await prisma.portfolioItem.count({ where: { userId: user.id } });
  if (count >= 40) {
    return { ok: false, message: "Limite de 40 itens no portfólio." };
  }

  await prisma.portfolioItem.create({
    data: {
      userId: user.id,
      kind: parsed.data.kind,
      title: parsed.data.title,
      issuer: parsed.data.issuer,
      completedAt: parsed.data.completedAt
        ? new Date(`${parsed.data.completedAt}T00:00:00.000Z`)
        : null,
      url: parsed.data.url,
      description: parsed.data.description,
    },
  });

  revalidatePath("/desenvolvimento");
  revalidatePath("/perfil");
  revalidatePath(`/pessoas/${user.id}`);
  return { ok: true, message: "Item adicionado ao portfólio." };
}

export async function removePortfolioItemAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemId = text(formData, "itemId");
  if (!itemId) return;

  await prisma.portfolioItem.deleteMany({ where: { id: itemId, userId: user.id } });
  revalidatePath("/desenvolvimento");
  revalidatePath("/perfil");
  revalidatePath(`/pessoas/${user.id}`);
}
