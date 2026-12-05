import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export const metadata: Metadata = {
  title: "Privacidade e LGPD",
  description: "Como a NEXA trata dados pessoais — minuta técnica.",
};

const sections = [
  {
    title: "Quais dados tratamos",
    body: "Dados de conta (nome, e-mail, senha protegida por hash, data de nascimento), informações acadêmicas que você decide preencher, registros de acesso e eventos de segurança. Não coletamos dados sensíveis.",
  },
  {
    title: "Por que tratamos",
    body: "Para operar a conta, adequar oportunidades à sua idade e etapa de ensino, proteger a plataforma e cumprir obrigações legais. A base legal predominante é a execução de contrato e o consentimento para informações opcionais.",
  },
  {
    title: "Controle de visibilidade",
    body: "Cada informação do perfil tem visibilidade própria: público, somente membros ou somente você. O padrão é restrito. Nada é publicado automaticamente.",
  },
  {
    title: "Menores de idade",
    body: "Contas de menores de 18 anos exigem declaração de ciência do responsável e começam com visibilidade restrita. Não há contato privado individual entre adultos e menores na plataforma.",
  },
  {
    title: "Seus direitos",
    body: "Você pode solicitar confirmação de tratamento, acesso, correção, portabilidade e eliminação dos dados. Os canais formais de atendimento serão publicados antes do lançamento público.",
  },
  {
    title: "Compartilhamento",
    body: "Nenhum dado pessoal é vendido. Provedores de infraestrutura e de inteligência artificial atuam como operadores, com escopo limitado à execução do serviço e minimização de dados.",
  },
];

export default function PrivacyPage() {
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
        <h1 className="mt-3 font-display text-4xl tracking-[-0.015em] text-ink">
          Privacidade e LGPD
        </h1>
        <p className="mt-4 rounded-xl border border-line bg-surface-muted/70 p-4 text-[13px] leading-relaxed text-ink-soft">
          Documento técnico de trabalho. Antes do lançamento público, esta política deve passar por
          revisão jurídica especializada, incluindo avaliação de impacto e encarregado de dados.
        </p>

        <div className="mt-10 space-y-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-[15px] font-semibold text-ink">{section.title}</h2>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{section.body}</p>
            </section>
          ))}
        </div>

        <Link href="/" className="mt-12 inline-block text-[13px] font-medium text-primary hover:text-primary-hover">
          Voltar ao site
        </Link>
      </main>
    </div>
  );
}
