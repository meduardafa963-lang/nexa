"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { resumeSettingsSchema } from "@/lib/validation/resume";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Resume settings belong to the session user; there is no id from the client. */
export async function updateResumeAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = resumeSettingsSchema.safeParse({
    objective: text(formData, "objective"),
    includeContact: formData.get("includeContact") === "on",
    includeSkills: formData.get("includeSkills") === "on",
    includePortfolio: formData.get("includePortfolio") === "on",
    includeProjects: formData.get("includeProjects") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise o objetivo e as seções escolhidas.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const data = parsed.data;
  await prisma.resume.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      objective: data.objective,
      includeContact: data.includeContact,
      includeSkills: data.includeSkills,
      includePortfolio: data.includePortfolio,
      includeProjects: data.includeProjects,
    },
    update: {
      objective: data.objective,
      includeContact: data.includeContact,
      includeSkills: data.includeSkills,
      includePortfolio: data.includePortfolio,
      includeProjects: data.includeProjects,
    },
  });

  revalidatePath("/curriculo");
  revalidatePath("/desenvolvimento");
  return { ok: true, message: "Currículo atualizado." };
}
