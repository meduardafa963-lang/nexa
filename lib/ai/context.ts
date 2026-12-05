import "server-only";

import { prisma } from "@/lib/db";
import { EDUCATION_LEVEL_LABELS, type EducationLevel } from "@/lib/constants/domain";
import { parseStringArray } from "@/lib/utils";

/**
 * Compact, opt-in summary of the person's own NEXA data, used as context for a
 * chat answer. Only fields the person already stored are included, and the
 * caller decides whether the person authorized it for this conversation.
 */
export async function buildProfileContext(userId: string): Promise<string | null> {
  const [user, profile, skills, portfolio, projects, applications] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { accountType: true },
    }),
    prisma.profile.findUnique({
      where: { userId },
      select: {
        headline: true,
        bio: true,
        educationLevel: true,
        institution: true,
        course: true,
        graduationYear: true,
        interests: true,
        knowledgeAreas: true,
        goals: true,
      },
    }),
    prisma.userSkill.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { skillKey: true, level: true, status: true, description: true },
    }),
    prisma.portfolioItem.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { kind: true, title: true, issuer: true, completedAt: true },
    }),
    prisma.project.findMany({
      where: { members: { some: { userId } } },
      orderBy: { updatedAt: "desc" },
      take: 10,
      select: { title: true, description: true, status: true, area: true },
    }),
    prisma.opportunityApplication.count({ where: { userId, status: "APPLIED" } }),
  ]);

  if (!user) return null;

  const lines: string[] = [];
  lines.push(`Tipo de conta: ${user.accountType}.`);

  if (profile) {
    const education = profile.educationLevel
      ? EDUCATION_LEVEL_LABELS[profile.educationLevel as EducationLevel] ??
        profile.educationLevel
      : null;
    if (education) lines.push(`Escolaridade: ${education}.`);
    if (profile.institution) lines.push(`Instituição: ${profile.institution}.`);
    if (profile.course) lines.push(`Curso: ${profile.course}.`);
    if (profile.graduationYear) lines.push(`Ano de conclusão previsto: ${profile.graduationYear}.`);
    if (profile.headline) lines.push(`Apresentação: ${profile.headline}.`);
    if (profile.bio) lines.push(`Bio: ${profile.bio.slice(0, 600)}.`);

    const interests = parseStringArray(profile.interests);
    if (interests.length) lines.push(`Interesses: ${interests.join(", ")}.`);
    const areas = parseStringArray(profile.knowledgeAreas);
    if (areas.length) lines.push(`Áreas de conhecimento: ${areas.join(", ")}.`);
    const goals = parseStringArray(profile.goals);
    if (goals.length) lines.push(`Objetivos declarados: ${goals.join(", ")}.`);
  }

  if (skills.length) {
    lines.push(
      `Competências: ${skills
        .map(
          (skill) =>
            `${skill.skillKey} (${skill.level}${skill.status === "VALIDATED" ? ", validada" : ", autodeclarada"})`,
        )
        .join("; ")}.`,
    );
  }

  if (portfolio.length) {
    lines.push(
      `Portfólio: ${portfolio
        .map(
          (item) =>
            `${item.title}${item.issuer ? ` — ${item.issuer}` : ""}${
              item.completedAt ? ` (${item.completedAt.getUTCFullYear()})` : ""
            }`,
        )
        .join("; ")}.`,
    );
  }

  if (projects.length) {
    lines.push(
      `Projetos: ${projects
        .map((project) => `${project.title} (${project.status.toLowerCase()})`)
        .join("; ")}.`,
    );
  }

  lines.push(`Candidaturas ativas em oportunidades: ${applications}.`);

  return lines.length > 1 ? lines.join("\n") : null;
}
