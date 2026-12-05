import { z } from "zod";

import {
  ACCOUNT_TYPES,
  EDUCATION_LEVELS,
  GOALS,
  KNOWLEDGE_AREAS,
  MIN_ACCOUNT_AGE,
  VISIBILITY_LEVELS,
} from "@/lib/constants/domain";

const email = z
  .string()
  .trim()
  .min(1, "Informe seu e-mail.")
  .max(254, "E-mail muito longo.")
  .toLowerCase()
  .pipe(z.email("Informe um e-mail válido."));

export const passwordSchema = z
  .string()
  .min(8, "A senha deve ter pelo menos 8 caracteres.")
  .max(72, "A senha deve ter no máximo 72 caracteres.")
  .regex(/[A-Za-zÀ-ÿ]/, "Inclua pelo menos uma letra.")
  .regex(/[0-9]/, "Inclua pelo menos um número.");

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, "Informe pelo menos 2 caracteres.")
  .max(80, "Use no máximo 80 caracteres.");

export const birthDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida.")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T12:00:00.000Z`)), "Data inválida.")
  .refine((value) => Date.parse(`${value}T12:00:00.000Z`) <= Date.now(), "Data inválida.")
  .refine((value) => {
    const age = yearsBetween(value);
    return age >= MIN_ACCOUNT_AGE && age <= 110;
  }, `A NEXA é destinada a pessoas com ${MIN_ACCOUNT_AGE} anos ou mais.`);

/** Whole years between an ISO yyyy-mm-dd string and today. */
export function yearsBetween(isoDate: string): number {
  const birth = new Date(`${isoDate}T12:00:00.000Z`);
  const now = new Date();
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const monthDelta = now.getUTCMonth() - birth.getUTCMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return age;
}

export const registerSchema = z
  .object({
    displayName: displayNameSchema,
    email,
    password: passwordSchema,
    confirmPassword: z.string(),
    accountType: z.enum(ACCOUNT_TYPES, { message: "Escolha o tipo de conta." }),
    birthDate: birthDateSchema,
    acceptTerms: z.literal("on", { message: "É necessário aceitar os termos." }),
    guardianAck: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  })
  .refine((data) => {
    return yearsBetween(data.birthDate) >= 18 || data.guardianAck === "on";
  }, {
    message: "Para menores de 18 anos, é necessário confirmar a ciência do responsável.",
    path: ["guardianAck"],
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Informe sua senha.").max(72),
});

export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, "Link inválido."),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export const mfaCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(6, "Informe o código do app autenticador.")
    .max(40, "Código muito longo.")
    .regex(/^[A-Za-z0-9\s-]+$/, "Use apenas letras, números e hífens."),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Informe a senha atual."),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
