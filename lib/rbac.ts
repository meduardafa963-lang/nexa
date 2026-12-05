import type { AccountType } from "@/lib/constants/domain";

/**
 * Server-side authorization map. Permissions are never inferred from the
 * client payload: a page/action resolves the session user, then asks `can()`.
 * Phase 1 defines the vocabulary; later phases add checks where features ship.
 */
export type Permission =
  | "profile.editOwn"
  | "project.create"
  | "project.join"
  | "community.create"
  | "community.moderate"
  | "opportunity.publish"
  | "competency.validate"
  | "ai.use"
  | "admin.review";

const ROLE_PERMISSIONS: Record<AccountType, Permission[]> = {
  STUDENT: ["profile.editOwn", "project.create", "project.join", "ai.use"],
  TEACHER: [
    "profile.editOwn",
    "project.create",
    "project.join",
    "community.create",
    "community.moderate",
    "competency.validate",
    "ai.use",
  ],
  COMPANY: ["profile.editOwn", "opportunity.publish", "ai.use"],
  UNIVERSITY: [
    "profile.editOwn",
    "opportunity.publish",
    "community.create",
    "ai.use",
  ],
};

export type AuthzUser = {
  accountType: string;
  isPlatformAdmin: boolean;
};

export function permissionsFor(user: AuthzUser): Permission[] {
  const base = ROLE_PERMISSIONS[user.accountType as AccountType] ?? [];
  if (!user.isPlatformAdmin) return [...base];
  return [...new Set<Permission>([...base, "admin.review", "community.moderate"])];
}

export function can(user: AuthzUser, permission: Permission): boolean {
  return permissionsFor(user).includes(permission);
}

export function asAccountType(value: string): AccountType {
  return (value as AccountType) ?? "STUDENT";
}
