import { FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { ResumeSettingsForm } from "@/components/resume/resume-settings-form";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { getResumeData } from "@/lib/resume";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Currículo" };

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 border-b border-line pb-1.5 text-[10.5px] font-semibold tracking-[0.12em] text-primary uppercase">
      {children}
    </h2>
  );
}

export default async function ResumePage() {
  const user = await requireUser();
  const resume = await getResumeData(user.id);
  if (!resume) redirect("/entrar");

  const { settings } = resume;
  const hasSkills = settings.includeSkills && resume.skillGroups.length > 0;
  const hasPortfolio = settings.includePortfolio && resume.portfolio.length > 0;
  const hasProjects = settings.includeProjects && resume.projects.length > 0;
  const contact = [resume.email, resume.location].filter(Boolean).join(" · ");

  const missing: string[] = [];
  if (resume.skillGroups.length === 0) missing.push("competências");
  if (resume.portfolio.length === 0) missing.push("portfólio");
  if (resume.projects.length === 0) missing.push("projetos concluídos");
  if (!resume.headline) missing.push("apresentação do perfil");

  return (
    <div className="max-w-5xl">
      <PageHeader
        eyebrow="Documento"
        title="Currículo"
        description="Gerado a partir do que você já registrou na NEXA, sem inventar experiências. Personalize o objetivo, escolha as seções e baixe em PDF."
        actions={
          <Link
            href="/api/curriculo/pdf"
            prefetch={false}
            className={buttonStyles({ size: "sm" })}
          >
            <FileText className="size-4" aria-hidden />
            Baixar PDF
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="rounded-card border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(18,12,43,0.05)] sm:p-8">
          <div className="mb-6">
            <div className="mb-4 h-0.5 w-10 rounded-full bg-primary" />
            <p className="font-display text-[2rem] leading-tight tracking-[-0.02em] text-ink">
              {resume.name}
            </p>
            {resume.headline ? (
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{resume.headline}</p>
            ) : null}
            {settings.includeContact && contact ? (
              <p className="mt-2 text-[11.5px] text-ink-faint">{contact}</p>
            ) : null}
          </div>

          <div className="space-y-6">
            {resume.summary ? (
              <section>
                <SectionTitle>Objetivo</SectionTitle>
                <p className="text-[13px] leading-relaxed text-ink-soft">{resume.summary}</p>
              </section>
            ) : null}

            {resume.education ? (
              <section>
                <SectionTitle>Formação</SectionTitle>
                <p className="text-[13px] font-medium text-ink">{resume.education.title}</p>
                {resume.education.meta ? (
                  <p className="mt-0.5 text-[11.5px] text-ink-faint">{resume.education.meta}</p>
                ) : null}
              </section>
            ) : null}

            {hasSkills ? (
              <section>
                <SectionTitle>Competências</SectionTitle>
                <div className="space-y-3">
                  {resume.skillGroups.map((group) => (
                    <div key={group.area}>
                      <p className="text-[11.5px] font-medium text-ink-soft">{group.area}</p>
                      <ul className="mt-1 flex flex-wrap gap-x-2.5 gap-y-1">
                        {group.items.map((item) => (
                          <li key={item.id} className="text-[12.5px] text-ink">
                            {item.label}{" "}
                            <span className="text-ink-faint">
                              ({item.levelLabel.toLowerCase()}
                              {item.validated ? ", validada" : ""})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {hasPortfolio ? (
              <section>
                <SectionTitle>Portfólio</SectionTitle>
                <ul className="space-y-3">
                  {resume.portfolio.map((item) => (
                    <li key={item.id}>
                      <p className="text-[13px] font-medium text-ink">{item.title}</p>
                      {item.meta ? (
                        <p className="mt-0.5 text-[11px] text-ink-faint">{item.meta}</p>
                      ) : null}
                      {item.description ? (
                        <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                          {item.description}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {hasProjects ? (
              <section>
                <SectionTitle>Projetos</SectionTitle>
                <ul className="space-y-3">
                  {resume.projects.map((project) => (
                    <li key={project.id}>
                      <p className="text-[13px] font-medium text-ink">{project.title}</p>
                      {project.meta ? (
                        <p className="mt-0.5 text-[11px] text-ink-faint">{project.meta}</p>
                      ) : null}
                      {project.description ? (
                        <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                          {project.description}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {!resume.summary && !resume.education && !hasSkills && !hasPortfolio && !hasProjects ? (
              <EmptyState
                icon={FileText}
                title="O documento está quase vazio"
                description="Preencha o perfil e registre competências ou itens do portfólio. O currículo mostra apenas o que existe."
                className="border-0 px-0 py-2"
              />
            ) : null}
          </div>

          <p className="mt-8 border-t border-line pt-3 text-[10.5px] text-ink-faint">
            Currículo gerado na NEXA em {formatDate(resume.generatedAt)}. O PDF usa o mesmo
            conteúdo desta prévia.
          </p>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Personalizar</CardTitle>
              <CardDescription>
                O objetivo substitui a bio no documento. Desmarque o que não quiser exibir.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResumeSettingsForm settings={settings} objective={resume.objective} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Antes de baixar</CardTitle>
              <CardDescription>O PDF reflete os dados salvos agora.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {missing.length > 0 ? (
                <p className="text-[12px] leading-relaxed text-ink-soft">
                  Ainda sem {missing.join(", ")}.{" "}
                  <Link
                    href="/desenvolvimento"
                    className="font-medium text-primary hover:text-primary-hover"
                  >
                    Completar em Meu desenvolvimento
                  </Link>
                  .
                </p>
              ) : (
                <p className="text-[12px] leading-relaxed text-ink-soft">
                  Perfil, competências, portfólio e projetos concluídos estão registrados.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Badge variant={resume.skillGroups.length > 0 ? "success" : "neutral"}>
                  {resume.skillGroups.length} competência(s)
                </Badge>
                <Badge variant={resume.portfolio.length > 0 ? "success" : "neutral"}>
                  {resume.portfolio.length} no portfólio
                </Badge>
                <Badge variant={resume.projects.length > 0 ? "success" : "neutral"}>
                  {resume.projects.length} projeto(s)
                </Badge>
              </div>
              <Link
                href="/api/curriculo/pdf"
                prefetch={false}
                className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full" })}
              >
                <FileText className="size-3.5" aria-hidden />
                Baixar PDF
              </Link>
            </CardContent>
          </Card>

          <p className="px-1 text-[11px] leading-relaxed text-ink-faint">
            O PDF é privado: só é gerado para a sua sessão. Contato, cidade e estado aparecem
            apenas se você mantiver a seção de contato marcada.
          </p>
        </aside>
      </div>
    </div>
  );
}
