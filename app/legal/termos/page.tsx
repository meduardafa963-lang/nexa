import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export const metadata: Metadata = {
  title: "Termos de uso",
  description: "Minuta dos termos de uso da NEXA, pendente de revisão jurídica.",
};

export default function TermsPage() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Logo />
          <ThemeToggle />
        </div>
      </header>
      <main id="conteudo" className="mx-auto max-w-3xl px-5 py-14">
        <p className="text-[11.5px] font-medium tracking-[0.14em] text-warning uppercase">
          Minuta em revisão jurídica
        </p>
        <h1 className="mt-3 font-display text-4xl tracking-[-0.015em] text-ink">Termos de uso</h1>
        <p className="mt-4 rounded-xl border border-line bg-surface-muted/70 p-4 text-[13px] leading-relaxed text-ink-soft">
          Este documento é um rascunho técnico para o desenvolvimento da plataforma. Ele ainda não
          constitui um contrato definitivo e deve ser revisado por assessoria jurídica antes de
          qualquer lançamento público. O cadastro exige o aceite desta versão e registra a data e a
          hora do consentimento.
        </p>

        <div className="mt-10 space-y-8 text-[14px] leading-relaxed text-ink-soft">
          <section>
            <h2 className="text-[15px] font-semibold text-ink">1. O que é a NEXA</h2>
            <p className="mt-2">
              A NEXA é uma plataforma de desenvolvimento acadêmico e profissional que reúne
              portfólio, competências, projetos colaborativos, comunidades e oportunidades.
              Funcionalidades podem estar em desenvolvimento e são sinalizadas como tal na interface.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-ink">2. Contas e responsabilidade</h2>
            <p className="mt-2">
              Cada pessoa é responsável pela veracidade das informações que publica. É proibido
              publicar conteúdos ilícitos, assediar outras pessoas, criar contas falsas ou se passar
              por instituições. Contas de empresas e universidades passam por verificação antes de
              publicar oportunidades.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-ink">3. Menores de idade</h2>
            <p className="mt-2">
              A plataforma é destinada a pessoas com 10 anos ou mais. Contas de menores de 18 anos
              exigem declaração de ciência do responsável legal e começam com visibilidade
              restrita. Não existem mensagens privadas individuais na versão atual.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-ink">4. Conteúdo e moderação</h2>
            <p className="mt-2">
              Conteúdos podem ser removidos quando violarem estes termos ou as regras de uma
              comunidade. Denúncias são analisadas por moderadores, com registro interno.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-ink">5. Encerramento</h2>
            <p className="mt-2">
              É possível solicitar o encerramento da conta. Dados exigidos por obrigação legal podem
              ser mantidos pelo prazo aplicável.
            </p>
          </section>
        </div>

        <Link href="/" className="mt-12 inline-block text-[13px] font-medium text-primary hover:text-primary-hover">
          Voltar ao site
        </Link>
      </main>
    </div>
  );
}
