import { z } from "zod";

import { RESUME_OBJECTIVE_MAX } from "@/lib/constants/resume";

const optionalObjective = z
  .string()
  .trim()
  .max(
    RESUME_OBJECTIVE_MAX,
    `Use no máximo ${RESUME_OBJECTIVE_MAX} caracteres no objetivo.`,
  )
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

export const resumeSettingsSchema = z.object({
  objective: optionalObjective,
  includeContact: z.boolean(),
  includeSkills: z.boolean(),
  includePortfolio: z.boolean(),
  includeProjects: z.boolean(),
});
