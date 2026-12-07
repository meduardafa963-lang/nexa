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

const plans = [
  {
    key: "STUDENT_FREE",
    name: "NEXA Free",
    accountTypes: ["STUDENT"],
    kind: "FREE",
    priceCents: 0,
    period: "MONTHLY",
    priceOnRequest: false,
    features: [
      "Perfil acadêmico.",
      "Passaporte de Competências.",
      "Comunidades e projetos.",
      "Acesso às oportunidades.",
      "Currículo básico.",
      "Acesso básico à NEXA AI.",
    ],
    limits: { aiDailyMessages: 20 },
  },
  {
    key: "STUDENT_PREMIUM",
    name: "NEXA Premium",
    accountTypes: ["STUDENT"],
    kind: "PAID",
    priceCents: 990,
    period: "MONTHLY",
    priceOnRequest: false,
    features: [
      "Tudo do plano Free.",
      "Limite ampliado de uso da NEXA AI.",
      "Modelos avançados de currículo.",
      "Relatórios detalhados de desenvolvimento.",
      "Ferramentas avançadas de planejamento.",
      "Recursos adicionais de personalização.",
    ],
    limits: { aiDailyMessages: 200 },
  },
  {
    key: "TEACHER_FREE",
    name: "Professor Gratuito",
    accountTypes: ["TEACHER"],
    kind: "FREE",
    priceCents: 0,
    period: "MONTHLY",
    priceOnRequest: false,
    features: [
      "Perfil profissional.",
      "Participação em comunidades.",
      "Compartilhamento de materiais.",
      "Orientação de estudantes.",
      "Validação de competências quando convidados.",
      "Participação em projetos autorizados.",
    ],
    limits: { aiDailyMessages: 20 },
  },
  {
    key: "COMPANY_ESSENTIAL",
    name: "Empresa Essencial",
    accountTypes: ["COMPANY"],
    kind: "PAID",
    priceCents: 4990,
    period: "MONTHLY",
    priceOnRequest: false,
    features: [
      "Perfil institucional.",
      "Divulgação da empresa.",
      "Publicação limitada de oportunidades.",
      "Gerenciamento de oportunidades.",
    ],
    limits: { opportunityPublications: 10 },
  },
  {
    key: "COMPANY_PRO",
    name: "Empresa Pro",
    accountTypes: ["COMPANY"],
    kind: "PAID",
    priceCents: 9990,
    period: "MONTHLY",
    priceOnRequest: false,
    features: [
      "Tudo do Essencial.",
      "Maior limite de publicações.",
      "Painel de gerenciamento.",
      "Acesso a portfólios públicos conforme permissões.",
      "Estatísticas de visualização e interesse.",
    ],
    limits: { opportunityPublications: 50 },
  },
  {
    key: "UNIVERSITY_ESSENTIAL",
    name: "Universidade Essencial",
    accountTypes: ["UNIVERSITY"],
    kind: "PAID",
    priceCents: 9990,
    period: "MONTHLY",
    priceOnRequest: false,
    features: [
      "Perfil institucional.",
      "Divulgação de cursos e eventos.",
      "Publicação de bolsas e oportunidades.",
      "Painel institucional.",
    ],
    limits: { opportunityPublications: 20 },
  },
  {
    key: "UNIVERSITY_PRO",
    name: "Universidade Pro",
    accountTypes: ["UNIVERSITY"],
    kind: "PAID",
    priceCents: 19990,
    period: "MONTHLY",
    priceOnRequest: false,
    features: [
      "Tudo do Essencial.",
      "Maior limite de publicações.",
      "Divulgação de programas acadêmicos.",
      "Divulgação de pesquisas e bolsas.",
      "Estatísticas de alcance.",
      "Ferramentas institucionais avançadas.",
    ],
    limits: { opportunityPublications: 100 },
  },
  {
    key: "UNIVERSITY_ENTERPRISE",
    name: "Universidade Enterprise",
    accountTypes: ["UNIVERSITY"],
    kind: "CUSTOM",
    priceCents: 0,
    period: "CUSTOM",
    priceOnRequest: true,
    features: [
      "Soluções para grandes instituições.",
      "Recursos e integrações personalizados.",
      "Condições comerciais negociadas.",
    ],
    limits: { opportunityPublications: null },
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

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { key: plan.key },
      update: {
        name: plan.name,
        accountTypes: JSON.stringify(plan.accountTypes),
        kind: plan.kind,
        priceCents: plan.priceCents,
        period: plan.period,
        priceOnRequest: plan.priceOnRequest,
        features: JSON.stringify(plan.features),
        limits: JSON.stringify(plan.limits),
        isProvisional: true,
        isActive: true,
      },
      create: {
        key: plan.key,
        name: plan.name,
        accountTypes: JSON.stringify(plan.accountTypes),
        kind: plan.kind,
        priceCents: plan.priceCents,
        period: plan.period,
        priceOnRequest: plan.priceOnRequest,
        features: JSON.stringify(plan.features),
        limits: JSON.stringify(plan.limits),
        isProvisional: true,
        isActive: true,
      },
    });
    console.log(`✓ plano: ${plan.key}`);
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
