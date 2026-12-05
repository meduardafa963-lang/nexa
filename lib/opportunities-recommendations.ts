import {
  EDUCATION_LEVEL_LABELS,
  type EducationLevel,
} from "@/lib/constants/domain";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  type OpportunityCategory,
} from "@/lib/constants/opportunities";
import {
  evaluateOpportunityEligibility,
  educationLevelsLabel,
  parseEducationLevels,
} from "@/lib/opportunities";

/**
 * Personalized opportunity ranking.
 *
 * Everything here is derived from data the person already entered — interests,
 * knowledge areas, education level, saved and applied opportunities — plus the
 * eligibility rules. Nothing is invented and no opaque model is involved: each
 * recommendation carries the reasons that put it there. Ineligible
 * opportunities are dropped before scoring, using the same server-side
 * eligibility check as the application flow.
 */

export type RecommendationProfile = {
  birthDate: Date;
  educationLevel: string | null;
  interests: string[];
  knowledgeAreas: string[];
  /** Categories of opportunities the person saved or applied to before. */
  followedCategories: string[];
};

export type RecommendationCandidate = {
  id: string;
  title: string;
  description: string;
  requirements?: string | null;
  category: string;
  modality: string;
  location: string | null;
  educationLevels: string;
  minAge: number | null;
  maxAge: number | null;
  deadline: Date;
  status: string;
  organization: { legalName: string };
};

export type Recommendation<T extends RecommendationCandidate = RecommendationCandidate> = {
  opportunity: T;
  score: number;
  reasons: string[];
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function haystack(candidate: RecommendationCandidate): string {
  return normalize(
    [
      candidate.title,
      candidate.description,
      candidate.requirements ?? "",
      candidate.location ?? "",
      candidate.organization.legalName,
    ].join(" "),
  );
}

/**
 * Score is only used for ordering. The reasons are what the interface shows,
 * so the person can tell why an item was suggested.
 */
export function recommendOpportunities<T extends RecommendationCandidate>(
  profile: RecommendationProfile,
  candidates: T[],
  options: { limit?: number; now?: Date } = {},
): Recommendation<T>[] {
  const limit = options.limit ?? 3;
  const now = options.now ?? new Date();
  const eligibilityProfile = {
    birthDate: profile.birthDate,
    educationLevel: profile.educationLevel,
  };
  const followed = new Set(profile.followedCategories);
  const interests = [...new Set([...profile.interests, ...profile.knowledgeAreas])].slice(0, 12);

  const scored: Recommendation<T>[] = [];

  for (const candidate of candidates) {
    const eligibility = evaluateOpportunityEligibility(eligibilityProfile, candidate, now);
    if (!eligibility.eligible) continue;

    const searchable = haystack(candidate);
    const reasons: string[] = [];
    let score = 0;

    for (const interest of interests) {
      const needle = normalize(interest);
      if (needle.length < 3) continue;
      if (searchable.includes(needle)) {
        score += 2;
        if (reasons.length < 2) reasons.push(`Combina com seu interesse em ${interest}.`);
      }
    }

    const levels = parseEducationLevels(candidate.educationLevels);
    const educationMatch =
      levels.length === 0 ||
      (profile.educationLevel !== null &&
        levels.includes(profile.educationLevel as EducationLevel));

    if (educationMatch && levels.length > 0) {
      score += 2;
      reasons.push(
        `Aberta para ${EDUCATION_LEVEL_LABELS[profile.educationLevel as EducationLevel] ?? educationLevelsLabel(levels)}.`,
      );
    }

    if (followed.has(candidate.category)) {
      score += 1.5;
      reasons.push(
        `Você já se interessou por ${OPPORTUNITY_CATEGORY_LABELS[candidate.category as OpportunityCategory]?.toLowerCase() ?? "esta categoria"}.`,
      );
    }

    if (reasons.length === 0) continue;

    scored.push({ opportunity: candidate, score, reasons });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.opportunity.deadline.getTime() - b.opportunity.deadline.getTime(),
  );

  return scored.slice(0, limit);
}
