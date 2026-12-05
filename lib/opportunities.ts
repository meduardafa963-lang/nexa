import {
  EDUCATION_LEVELS,
  EDUCATION_LEVEL_LABELS,
  type EducationLevel,
} from "@/lib/constants/domain";
import { fullAge, parseStringArray } from "@/lib/utils";

/** Stored education levels are a JSON array; ignore unknown values. */
export function parseEducationLevels(value: string | null | undefined): EducationLevel[] {
  const allowed = new Set<string>(EDUCATION_LEVELS);
  return parseStringArray(value).filter((item): item is EducationLevel => allowed.has(item));
}

export function educationLevelsLabel(levels: EducationLevel[]): string {
  if (levels.length === 0) return "Qualquer escolaridade";
  return levels.map((level) => EDUCATION_LEVEL_LABELS[level]).join(", ");
}

/** Deadline is stored at UTC midnight; the application stays open all day. */
export function deadLineEnd(deadline: Date): Date {
  return new Date(
    Date.UTC(
      deadline.getUTCFullYear(),
      deadline.getUTCMonth(),
      deadline.getUTCDate(),
      23,
      59,
      59,
      999,
    ),
  );
}

/** Calendar entry created when someone applies: the deadline, end of day. */
export function deadlineCalendarStart(deadline: Date): Date {
  return new Date(
    Date.UTC(
      deadline.getUTCFullYear(),
      deadline.getUTCMonth(),
      deadline.getUTCDate(),
      23,
      59,
    ),
  );
}

export function isOpportunityOpen(
  opportunity: { status: string; deadline: Date },
  now = new Date(),
): boolean {
  return (
    opportunity.status === "PUBLISHED" &&
    deadLineEnd(opportunity.deadline).getTime() >= now.getTime()
  );
}

export type EligibilityProfile = {
  birthDate: Date;
  educationLevel: string | null;
};

export type EligibilityOpportunity = {
  status: string;
  deadline: Date;
  minAge: number | null;
  maxAge: number | null;
  educationLevels: string;
};

export type EligibilityResult = {
  eligible: boolean;
  reasons: string[];
};

/**
 * Server-side eligibility check. Age is measured on the deadline day, so a
 * birthday before the deadline counts. The UI may show the same reasons, but
 * the decision that matters is always this function's result.
 */
export function evaluateOpportunityEligibility(
  profile: EligibilityProfile,
  opportunity: EligibilityOpportunity,
  now = new Date(),
): EligibilityResult {
  const reasons: string[] = [];

  if (!isOpportunityOpen(opportunity, now)) {
    reasons.push("A oportunidade não está mais aceitando candidaturas.");
  }

  const age = fullAge(profile.birthDate, opportunity.deadline);
  if (opportunity.minAge !== null && age < opportunity.minAge) {
    reasons.push(`Idade mínima de ${opportunity.minAge} anos.`);
  }
  if (opportunity.maxAge !== null && age > opportunity.maxAge) {
    reasons.push(`Idade máxima de ${opportunity.maxAge} anos.`);
  }

  const levels = parseEducationLevels(opportunity.educationLevels);
  if (levels.length > 0) {
    if (!profile.educationLevel) {
      reasons.push("Informe sua escolaridade no perfil para verificar a elegibilidade.");
    } else if (!levels.includes(profile.educationLevel as EducationLevel)) {
      reasons.push(`Aberta para: ${educationLevelsLabel(levels)}.`);
    }
  }

  return { eligible: reasons.length === 0, reasons };
}
