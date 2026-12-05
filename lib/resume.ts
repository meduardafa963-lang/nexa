import "server-only";

import { prisma } from "@/lib/db";
import {
  EDUCATION_LEVEL_LABELS,
  type EducationLevel,
} from "@/lib/constants/domain";
import { PORTFOLIO_KIND_LABELS, type PortfolioKind } from "@/lib/constants/portfolio";
import {
  RESUME_DEFAULT_SETTINGS,
  type ResumeSettings,
} from "@/lib/constants/resume";
import {
  SKILL_LEVEL_LABELS,
  skillArea,
  skillLabel,
  type SkillLevel,
} from "@/lib/constants/skills";
import { formatMonth } from "@/lib/utils";

export type ResumeEducation = {
  title: string;
  meta: string | null;
};

export type ResumeSkillGroup = {
  area: string;
  items: { id: string; label: string; levelLabel: string; validated: boolean }[];
};

export type ResumePortfolioItem = {
  id: string;
  title: string;
  meta: string | null;
  description: string | null;
};

export type ResumeProject = {
  id: string;
  title: string;
  meta: string | null;
  description: string | null;
};

export type ResumeData = {
  name: string;
  email: string;
  headline: string | null;
  /** Saved objective; the document falls back to the bio when it is empty. */
  objective: string | null;
  summary: string | null;
  location: string | null;
  settings: ResumeSettings;
  education: ResumeEducation | null;
  skillGroups: ResumeSkillGroup[];
  portfolio: ResumePortfolioItem[];
  projects: ResumeProject[];
  generatedAt: Date;
};

/**
 * Everything the resume shows comes from records the person owns. Completed
 * projects are shared progress, so only the participant's own memberships are
 * read; nothing is inferred or invented.
 */
export async function getResumeData(userId: string): Promise<ResumeData | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      resume: true,
      skills: { orderBy: { createdAt: "desc" } },
      portfolioItems: {
        orderBy: [{ completedAt: "desc" }, { createdAt: "desc" }],
      },
      projectMemberships: {
        where: { project: { status: "COMPLETED" } },
        include: { project: true },
      },
    },
  });
  if (!user) return null;

  const profile = user.profile;
  const settings: ResumeSettings = user.resume
    ? {
        includeContact: user.resume.includeContact,
        includeSkills: user.resume.includeSkills,
        includePortfolio: user.resume.includePortfolio,
        includeProjects: user.resume.includeProjects,
      }
    : RESUME_DEFAULT_SETTINGS;

  const levelLabel = profile?.educationLevel
    ? (EDUCATION_LEVEL_LABELS[profile.educationLevel as EducationLevel] ??
      profile.educationLevel)
    : null;
  const educationTitle = profile?.course || levelLabel;
  const education = educationTitle
    ? {
        title: educationTitle,
        meta:
          [
            profile?.institution,
            profile?.course ? levelLabel : null,
            profile?.graduationYear ? String(profile.graduationYear) : null,
          ]
            .filter(Boolean)
            .join(" · ") || null,
      }
    : null;

  const groups = new Map<string, ResumeSkillGroup["items"]>();
  const skills = [...user.skills].sort(
    (a, b) =>
      skillArea(a.skillKey).localeCompare(skillArea(b.skillKey), "pt-BR") ||
      skillLabel(a.skillKey).localeCompare(skillLabel(b.skillKey), "pt-BR"),
  );
  for (const skill of skills) {
    const area = skillArea(skill.skillKey);
    const item = {
      id: skill.id,
      label: skillLabel(skill.skillKey),
      levelLabel: SKILL_LEVEL_LABELS[skill.level as SkillLevel] ?? skill.level,
      validated: skill.status === "VALIDATED",
    };
    const group = groups.get(area);
    if (group) group.push(item);
    else groups.set(area, [item]);
  }

  const projects = [...user.projectMemberships]
    .filter((membership) => membership.project.completedAt)
    .sort(
      (a, b) =>
        (b.project.completedAt?.getTime() ?? 0) - (a.project.completedAt?.getTime() ?? 0),
    )
    .map((membership) => ({
      id: membership.project.id,
      title: membership.project.title,
      meta: [
        membership.project.area,
        membership.project.completedAt
          ? `Concluído em ${formatMonth(membership.project.completedAt)}`
          : null,
        membership.role === "OWNER" ? "Criador" : "Participante",
      ]
        .filter(Boolean)
        .join(" · "),
      description: membership.project.description,
    }));

  return {
    name: user.displayName,
    email: user.email,
    headline: profile?.headline ?? null,
    objective: user.resume?.objective ?? null,
    summary: user.resume?.objective ?? profile?.bio ?? null,
    location: [profile?.city, profile?.state].filter(Boolean).join(", ") || null,
    settings,
    education,
    skillGroups: Array.from(groups.entries()).map(([area, items]) => ({ area, items })),
    portfolio: user.portfolioItems.map((item) => ({
      id: item.id,
      title: item.title,
      meta:
        [
          PORTFOLIO_KIND_LABELS[item.kind as PortfolioKind] ?? item.kind,
          item.issuer,
          item.completedAt ? formatMonth(item.completedAt) : null,
        ]
          .filter(Boolean)
          .join(" · ") || null,
      description: item.description,
    })),
    projects,
    generatedAt: new Date(),
  };
}

export function resumeFileName(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `curriculo-${slug || "nexa"}.pdf`;
}
