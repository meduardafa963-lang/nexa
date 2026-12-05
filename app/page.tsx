import {
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  BriefcaseBusiness,
  Building2,
  Compass,
  GraduationCap,
  Layers,
  LockKeyhole,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";

const capabilities = [
  {
    icon: Layers,
    title: "Passaporte de Competências",
    description:
      "Registre competências com nível e comprovações opcionais. Diferencie o que você declarou do que um professor validou.",
  },
  {
    icon: Users,
    title: "Projetos colaborativos",
    description:
      "Crie projetos com etapas, tarefas e prazos. Ao concluir, as contribuições entram no portfólio de quem participou.",
  },
  {
    icon: BadgeCheck,
    title: "Oportunidades verificadas",
    description:
      "Estágios, bolsas, olimpíadas e programas acadêmicos publicados por organizações com verificação aprovada.",
  },
  {
    icon: Sparkles,
    title: "NEXA AI",
    description:
      "Orientação acadêmica e profissional com contexto autorizado do seu perfil — e limites de uso claros.",
  },
];

const audiences = [
  {
    icon: GraduationCap,
    title: "Estudantes",
    description:
      "Do 9º ano à pós-graduação: competências, portfólio, currículo e oportunidades compatíveis com sua etapa.",
  },
  {
    icon: BookOpenCheck,
    title: "Professores",
    description:
      "Oriente estudantes, compartilhe materiais e valide competências quando convidado.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Empresas",
    description:
      "Publique oportunidades após verificação e conheça portfólios públicos de estudantes.",
  },
  {
    icon: Building2,
    title: "Universidades",
    description:
      "Divulgue cursos, bolsas, eventos e programas de pesquisa para quem está escolhendo o próximo passo.",
  },
];

const principles = [
  {
    icon: LockKeyhole,
    title: "Privacidade por padrão",
    description:
      "Nada do seu perfil é público automaticamente. Cada informação tem visibilidade própria.",
  },
  {
    icon: Compass,
    title: "Sem atalhos falsos",
    description:
      "Não inventamos experiências, não vendemos dados e não escondemos o que ainda está em construção.",
  },
  {
    icon: Layers,
    title: "Feita para menores também",
    description:
      "Contas de menores têm proteção adicional, sem contato privado individual com adultos.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="aurora" aria-hidden />

      <header className="relative z-10 border-b border-line/70">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-7 text-[13.5px] text-ink-soft md:flex" aria-label="Navegação principal">
            <a className="transition-colors hover:text-ink" href="#como-funciona">
              Como funciona
            </a>
            <a className="transition-colors hover:text-ink" href="#para-quem">
              Para quem
            </a>
            <a className="transition-colors hover:text-ink" href="#principios">
              Princípios
            </a>
          </nav>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            {user ? (
              <Link href="/inicio" className={buttonStyles({ size: "sm" })}>
                Abrir painel
              </Link>
            ) : (
              <>
                <Link
                  href="/entrar"
                  className={buttonStyles({ variant: "ghost", size: "sm", className: "hidden sm:inline-flex" })}
                >
                  Entrar
                </Link>
                <Link href="/cadastro" className={buttonStyles({ size: "sm" })}>
                  Criar conta
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="conteudo" className="relative z-10">
        <section className="mx-auto grid w-full max-w-6xl gap-16 px-5 pt-16 pb-20 sm:px-6 sm:pt-24 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
          <div>
            <Badge variant="brand" className="mb-6 px-3 py-1.5 text-[11.5px] tracking-[0.06em] uppercase">
              Plataforma acadêmica e profissional
            </Badge>
            <h1 className="font-display text-[2.9rem] leading-[1.02] tracking-[-0.02em] text-ink sm:text-6xl lg:text-[4.1rem]">
              Conecte-se ao seu{" "}
              <em className="not-italic text-primary">
                <span className="font-display italic">futuro</span>
              </em>
              .
            </h1>
            <p className="mt-6 max-w-xl text-[15.5px] leading-relaxed text-ink-soft">
              A NEXA transforma potencial em competências demonstráveis: um espaço único para
              aprender, construir projetos, registrar conquistas e encontrar oportunidades
              compatíveis com o seu momento.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/cadastro" className={buttonStyles({ size: "lg" })}>
                Criar minha conta
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/entrar" className={buttonStyles({ variant: "secondary", size: "lg" })}>
                Já tenho conta
              </Link>
            </div>
            <p className="mt-5 text-[12.5px] text-ink-faint">
              Gratuito para estudantes · Sem anúncios · Privacidade configurável
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="absolute -inset-6 rounded-[2rem] bg-surface-strong/40 blur-2xl" aria-hidden />
            <div className="relative space-y-4">
              <div className="rounded-card border border-line bg-surface p-5 shadow-[0_24px_60px_-40px_rgba(22,12,61,0.45)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.12em] text-ink-faint uppercase">
                      Passaporte de competências
                    </p>
                    <p className="mt-1.5 text-[15px] font-semibold text-ink">Pesquisa aplicada</p>
                  </div>
                  <Badge variant="success">validada</Badge>
                </div>
                <div className="mt-5 space-y-3">
                  {[
                    { label: "Comunicação", level: "Avançado", width: "88%" },
                    { label: "Análise de dados", level: "Intermediário", width: "62%" },
                    { label: "Trabalho em equipe", level: "Avançado", width: "78%" },
                  ].map((skill) => (
                    <div key={skill.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="text-ink">{skill.label}</span>
                        <span className="text-ink-faint">{skill.level}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
                        <div className="h-full rounded-full bg-primary/80" style={{ width: skill.width }} />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-5 border-t border-line pt-3 text-[11.5px] text-ink-faint">
                  Exemplo ilustrativo de um passaporte.
                </p>
              </div>

              <div className="ml-auto w-[88%] rounded-card border border-line bg-surface/90 p-4 backdrop-blur">
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <BriefcaseBusiness className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium text-ink">
                      Bolsa de Iniciação Científica
                    </p>
                    <p className="text-[12px] text-ink-faint">Universidade verificada · prazo em 12 dias</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="border-y border-line bg-surface/60">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-[11.5px] font-medium tracking-[0.14em] text-ink-faint uppercase">
                Como funciona
              </p>
              <h2 className="mt-3 font-display text-[2.1rem] leading-tight tracking-[-0.015em] text-ink sm:text-4xl">
                Uma plataforma, não mais uma rede social.
              </h2>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">
                Cada parte da NEXA existe para produzir algo concreto: uma competência registrada,
                um projeto concluído, uma candidatura acompanhada.
              </p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {capabilities.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-card border border-line bg-surface p-6">
                  <span className="inline-flex size-10 items-center justify-center rounded-[0.7rem] bg-primary-soft text-primary">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-[15px] font-semibold text-ink">{title}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="para-quem" className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-[11.5px] font-medium tracking-[0.14em] text-ink-faint uppercase">
              Para quem
            </p>
            <h2 className="mt-3 font-display text-[2.1rem] leading-tight tracking-[-0.015em] text-ink sm:text-4xl">
              Quatro tipos de conta, permissões distintas.
            </h2>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {audiences.map(({ icon: Icon, title, description }) => (
              <div key={title} className="bg-surface p-6">
                <Icon className="size-5 text-primary" aria-hidden />
                <h3 className="mt-4 text-[14.5px] font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{description}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[12.5px] text-ink-faint">
            Cada tipo de conta tem permissões próprias verificadas no servidor — não no navegador.
          </p>
        </section>

        <section id="principios" className="border-t border-line bg-surface/60">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
              <div>
                <p className="text-[11.5px] font-medium tracking-[0.14em] text-ink-faint uppercase">
                  Princípios
                </p>
                <h2 className="mt-3 font-display text-[2.1rem] leading-tight tracking-[-0.015em] text-ink sm:text-4xl">
                  Construída com responsabilidade desde a fundação.
                </h2>
                <p className="mt-4 text-[14px] leading-relaxed text-ink-soft">
                  A NEXA atende menores de idade. Por isso segurança, privacidade e transparência
                  são decisões de arquitetura, não um recurso adicionado no final.
                </p>
              </div>
              <div className="space-y-6">
                {principles.map(({ icon: Icon, title, description }) => (
                  <div key={title} className="flex gap-4">
                    <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-primary">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-[14.5px] font-semibold text-ink">{title}</h3>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-6">
          <div className="rounded-card border border-line bg-surface px-6 py-12 text-center sm:px-12">
            <h2 className="mx-auto max-w-2xl font-display text-[2rem] leading-tight tracking-[-0.015em] text-ink sm:text-4xl">
              Comece pelo que você já tem: seu percurso.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-[14px] leading-relaxed text-ink-soft">
              Criar a conta leva um minuto. Você completa o perfil no seu ritmo — sem exigir tudo
              antes de usar.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/cadastro" className={buttonStyles({ size: "lg" })}>
                Criar conta gratuita
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/entrar" className={buttonStyles({ variant: "secondary", size: "lg" })}>
                Entrar
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-[12.5px] leading-relaxed text-ink-faint">
              Conecte-se ao seu futuro. Plataforma em desenvolvimento — Fase 1 (fundação).
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[12.5px] text-ink-soft">
            <Link className="hover:text-ink" href="/legal/termos">
              Termos de uso
            </Link>
            <Link className="hover:text-ink" href="/legal/privacidade">
              Privacidade e LGPD
            </Link>
            <Link className="hover:text-ink" href="/ajuda">
              Central de ajuda
            </Link>
            <Link className="hover:text-ink" href="/premium">
              NEXA Premium
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
