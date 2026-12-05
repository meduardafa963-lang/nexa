/**
 * Development seed. Creates one database-backed account per account type so the
 * four permission models can be exercised locally. These are real rows in the
 * local database — not mock UI data — and must never be seeded in production.
 *
 * Credentials: senha "NexaDemo2026" (only for local development).
 * Run with: npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "NexaDemo2026";

const accounts = [
  {
    email: "estudante@nexa.local",
    displayName: "Ana Ribeiro",
    accountType: "STUDENT",
    birthDate: "2008-04-12",
    educationLevel: "ENSINO_MEDIO",
    headline: "Estudante do 2º ano interessada em dados e pesquisa",
    interests: ["Tecnologia", "Matemática"],
    goals: ["Entrar na universidade", "Desenvolver competências"],
  },
  {
    email: "professor@nexa.local",
    displayName: "Marcos Tavares",
    accountType: "TEACHER",
    birthDate: "1985-09-03",
    educationLevel: "POS_GRADUACAO",
    headline: "Professor de matemática e orientador de projetos",
    interests: ["Matemática", "Educação"],
    goals: ["Participar de projetos"],
  },
  {
    email: "empresa@nexa.local",
    displayName: "Instituto Horizonte",
    accountType: "COMPANY",
    birthDate: "1990-01-15",
    educationLevel: null,
    headline: "Organização de educação e tecnologia",
    interests: ["Tecnologia", "Gestão e negócios"],
    goals: [],
  },
  {
    email: "universidade@nexa.local",
    displayName: "Universidade Aurora",
    accountType: "UNIVERSITY",
    birthDate: "1990-01-15",
    educationLevel: null,
    headline: "Instituição de ensino e pesquisa",
    interests: ["Pesquisa", "Ciências da natureza"],
    goals: [],
  },
] as const;

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  for (const account of accounts) {
    const existing = await prisma.user.findUnique({ where: { email: account.email } });
    if (existing) {
      console.log(`· já existe: ${account.email}`);
      continue;
    }

    await prisma.user.create({
      data: {
        email: account.email,
        displayName: account.displayName,
        accountType: account.accountType,
        passwordHash,
        birthDate: new Date(`${account.birthDate}T12:00:00.000Z`),
        termsAcceptedAt: new Date(),
        onboardingCompletedAt: new Date(),
        profile: {
          create: {
            headline: account.headline,
            educationLevel: account.educationLevel,
            interests: JSON.stringify(account.interests),
            goals: JSON.stringify(account.goals),
            privacy: JSON.stringify({
              profile: "MEMBERS",
              bio: "MEMBERS",
              institution: "MEMBERS",
              city: "PRIVATE",
              interests: "MEMBERS",
            }),
          },
        },
      },
    });
    console.log(`✓ criado: ${account.email} (${account.accountType})`);
  }

  console.log(`\nSenha das contas de demonstração: ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
