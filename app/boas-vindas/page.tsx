import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OnboardingWizard } from "@/app/boas-vindas/onboarding-wizard";
import { skipOnboardingAction } from "@/app/actions/onboarding";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { toProfileData } from "@/lib/profile";
import { firstName } from "@/lib/utils";

export const metadata: Metadata = { title: "Boas-vindas" };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (user.onboardingCompletedAt) redirect("/inicio");

  const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
  const data = toProfileData(profile);

  return (
    <div className="relative min-h-dvh">
      <div className="aurora" aria-hidden />
      <header className="relative z-10 border-b border-line">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-5">
          <Logo href="/inicio" />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="flex items-center gap-2.5">
              <Avatar name={user.displayName} size="sm" />
              <span className="hidden text-[12.5px] text-ink-soft sm:inline">
                {firstName(user.displayName)}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main id="conteudo" className="relative z-10 mx-auto w-full max-w-4xl px-5 py-12">
        <div className="flex flex-col gap-2">
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
            Configuração inicial
          </p>
          <h1 className="font-display text-[2.1rem] leading-tight tracking-[-0.015em] text-ink sm:text-[2.6rem]">
            Vamos personalizar sua NEXA
          </h1>
          <p className="max-w-xl text-[13.5px] leading-relaxed text-ink-soft">
            Três passos, todos editáveis depois. Você pode pular agora e completar quando quiser —
            nada aqui é publicado automaticamente.
          </p>
        </div>

        <div className="mt-8">
          <OnboardingWizard
            defaultValues={{
              displayName: user.displayName,
              educationLevel: data.educationLevel ?? "",
              institution: data.institution ?? "",
              course: data.course ?? "",
              graduationYear: data.graduationYear ? String(data.graduationYear) : "",
              headline: data.headline ?? "",
              bio: data.bio ?? "",
              interests: data.interests,
              goals: data.goals,
            }}
          />
        </div>

        <form action={skipOnboardingAction} className="mt-6 text-center">
          <button
            type="submit"
            className="text-[12.5px] text-ink-faint underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink"
          >
            Pular por agora e ir para o painel
          </button>
        </form>
      </main>
    </div>
  );
}
