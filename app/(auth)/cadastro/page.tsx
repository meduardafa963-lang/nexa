import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { RegisterForm } from "@/app/(auth)/cadastro/register-form";
import { getCurrentUser } from "@/lib/auth/session";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  ACCOUNT_TYPES,
  ACCOUNT_TYPE_DESCRIPTIONS,
  ACCOUNT_TYPE_LABELS,
  type AccountType,
} from "@/lib/constants/domain";

export const metadata: Metadata = { title: "Criar conta" };

const typeIcons: Record<AccountType, string> = {
  STUDENT: "Estudante",
  TEACHER: "Professor",
  COMPANY: "Empresa",
  UNIVERSITY: "Universidade",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const { tipo } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect("/inicio");

  const selected = ACCOUNT_TYPES.find((type) => type === tipo);

  if (!selected) {
    return (
      <div>
        <p className="text-[11.5px] font-medium tracking-[0.14em] text-ink-faint uppercase">
          Passo 1 de 2
        </p>
        <h1 className="mt-3 font-display text-[2.2rem] leading-tight tracking-[-0.015em] text-ink">
          Que tipo de conta você precisa?
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">
          Cada tipo de conta tem permissões próprias. Você poderá solicitar outra depois.
        </p>

        <ul className="mt-7 space-y-3">
          {ACCOUNT_TYPES.map((type) => (
            <li key={type}>
              <Link
                href={`/cadastro?tipo=${type}`}
                className="group flex items-center gap-4 rounded-card border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-muted"
              >
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-semibold tracking-wide text-primary">
                  {typeIcons[type].slice(0, 2).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium text-ink">
                    {ACCOUNT_TYPE_LABELS[type]}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-soft">
                    {ACCOUNT_TYPE_DESCRIPTIONS[type]}
                  </span>
                </span>
                <ArrowRight
                  className="size-4 shrink-0 text-ink-faint transition-colors group-hover:text-ink"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-7 text-center text-[13px] text-ink-soft">
          Já tem conta?{" "}
          <Link href="/entrar" className="font-medium text-primary hover:text-primary-hover">
            Entrar
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/cadastro"
        className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-soft transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Escolher outro tipo de conta
      </Link>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Badge variant="brand">{ACCOUNT_TYPE_LABELS[selected]}</Badge>
        <span className="text-[11.5px] tracking-[0.08em] text-ink-faint uppercase">Passo 2 de 2</span>
      </div>

      <h1 className="mt-3 font-display text-[2.2rem] leading-tight tracking-[-0.015em] text-ink">
        Criar sua conta
      </h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">
        {ACCOUNT_TYPE_DESCRIPTIONS[selected]}
      </p>

      <div className="mt-7">
        <RegisterForm accountType={selected} />
      </div>

      <p className="mt-7 text-center text-[13px] text-ink-soft">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-medium text-primary hover:text-primary-hover">
          Entrar
        </Link>
      </p>
      <p className="mt-3 text-center text-[12px] text-ink-faint">
        Contas de empresas e instituições passam por verificação antes de publicar oportunidades.
      </p>
      <div className="mt-4 text-center">
        <Link
          href="/ajuda"
          className={buttonStyles({ variant: "ghost", size: "sm", className: "text-[12.5px]" })}
        >
          Preciso de ajuda com o cadastro
        </Link>
      </div>
    </div>
  );
}
