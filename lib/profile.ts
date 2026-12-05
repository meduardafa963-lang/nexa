import type { Profile } from "@prisma/client";

import type { PrivacyField } from "@/lib/validation/profile";
import type { Visibility } from "@/lib/constants/domain";
import { parseJsonObject, parseStringArray } from "@/lib/utils";

export type ProfileData = {
  headline: string | null;
  bio: string | null;
  educationLevel: string | null;
  institution: string | null;
  course: string | null;
  graduationYear: number | null;
  city: string | null;
  state: string | null;
  interests: string[];
  goals: string[];
  privacy: Record<PrivacyField, Visibility>;
};

const DEFAULT_PRIVACY: Record<PrivacyField, Visibility> = {
  profile: "MEMBERS",
  bio: "MEMBERS",
  institution: "MEMBERS",
  city: "PRIVATE",
  interests: "MEMBERS",
  skills: "MEMBERS",
  portfolio: "MEMBERS",
  projects: "MEMBERS",
};

const PRIVACY_KEYS: PrivacyField[] = [
  "profile",
  "bio",
  "institution",
  "city",
  "interests",
  "skills",
  "portfolio",
  "projects",
];

export function toProfileData(profile: Profile | null): ProfileData {
  const raw = parseJsonObject(profile?.privacy);
  const privacy = { ...DEFAULT_PRIVACY };
  for (const key of PRIVACY_KEYS) {
    const value = raw[key];
    if (value === "PUBLIC" || value === "MEMBERS" || value === "PRIVATE") {
      privacy[key] = value;
    }
  }

  return {
    headline: profile?.headline ?? null,
    bio: profile?.bio ?? null,
    educationLevel: profile?.educationLevel ?? null,
    institution: profile?.institution ?? null,
    course: profile?.course ?? null,
    graduationYear: profile?.graduationYear ?? null,
    city: profile?.city ?? null,
    state: profile?.state ?? null,
    interests: parseStringArray(profile?.interests),
    goals: parseStringArray(profile?.goals),
    privacy,
  };
}

const COMPLETENESS_ITEMS: { key: keyof ProfileData; label: string; check: (p: ProfileData) => boolean }[] = [
  { key: "headline", label: "Adicionar uma apresentação curta", check: (p) => Boolean(p.headline) },
  { key: "bio", label: "Escrever sua bio", check: (p) => Boolean(p.bio && p.bio.length > 20) },
  { key: "educationLevel", label: "Informar sua etapa de ensino", check: (p) => Boolean(p.educationLevel) },
  { key: "institution", label: "Informar sua instituição", check: (p) => Boolean(p.institution) },
  { key: "interests", label: "Escolher áreas de interesse", check: (p) => p.interests.length > 0 },
  { key: "goals", label: "Definir seus objetivos", check: (p) => p.goals.length > 0 },
  { key: "city", label: "Informar sua localização", check: (p) => Boolean(p.city) },
];

export function profileCompleteness(profile: ProfileData): {
  percent: number;
  missing: string[];
} {
  const done = COMPLETENESS_ITEMS.filter((item) => item.check(profile));
  const missing = COMPLETENESS_ITEMS.filter((item) => !item.check(profile)).map((item) => item.label);
  return {
    percent: Math.round((done.length / COMPLETENESS_ITEMS.length) * 100),
    missing,
  };
}
