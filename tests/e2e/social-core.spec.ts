import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

import { loginWithMfa } from "./mfa";

/**
 * Núcleo social da Fase 2, ponta a ponta, com três contas reais.
 *
 * Roda contra o PostgreSQL de teste (`nexa_test`; ver playwright.config.ts e setup-db.cjs),
 * nunca contra o banco de desenvolvimento.
 */

const PASSWORD = "NexaDemo2026";
const prisma = new PrismaClient();

/** A conta institucional (admin no teste) passa pela verificação em duas etapas. */
async function login(page: Page, email: string) {
  await loginWithMfa(page, prisma, email, PASSWORD);
}

async function open(page: Page, path: string) {
  const response = await page.goto(path);
  await page.waitForLoadState("networkidle");
  return response;
}

test.afterAll(async () => {
  // O banco é exclusivo do teste, mas limpamos o conteúdo para deixar o estado previsível.
  await prisma.report.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.community.deleteMany();
  await prisma.post.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.skillValidation.deleteMany();
  await prisma.skillEvidence.deleteMany();
  await prisma.userSkill.deleteMany();
  await prisma.portfolioItem.deleteMany();
  await prisma.resume.deleteMany();
  await prisma.project.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.projectTask.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.notificationPreference.deleteMany();
  await prisma.user.updateMany({ data: { isPlatformAdmin: false } });
  await prisma.$disconnect();
});

test("núcleo social: publicar, interagir, notificar, denunciar, moderar e respeitar privacidade", async ({
  browser,
}) => {
  const ana = await prisma.user.findUniqueOrThrow({ where: { email: "estudante@nexa.local" } });
  const prof = await prisma.user.findUniqueOrThrow({ where: { email: "professor@nexa.local" } });
  const uni = await prisma.user.findUniqueOrThrow({ where: { email: "universidade@nexa.local" } });

  await prisma.user.update({ where: { id: uni.id }, data: { isPlatformAdmin: true } });

  const anaCtx = await browser.newContext();
  const profCtx = await browser.newContext();
  const uniCtx = await browser.newContext();
  const anaPage = await anaCtx.newPage();
  const profPage = await profCtx.newPage();

  // Remoções pedem confirmação; aceitamos os diálogos no teste.
  profPage.on("dialog", (dialog) => dialog.accept());
  anaPage.on("dialog", (dialog) => dialog.accept());
  const anaBody = "Verificação Fase 2 — dúvida da Ana sobre dados abertos.";
  const profBody = "Verificação Fase 2 — publicação do professor para denúncia.";
  const communityBody = "Verificação Fase 2 — post interno da comunidade.";

  try {
    await test.step("duas contas entram", async () => {
      await login(anaPage, ana.email);
      await login(profPage, prof.email);
    });

    let anaPostId = "";
    let profPostId = "";

    await test.step("Ana publica uma pergunta e o conteúdo persiste", async () => {
      await anaPage.fill("#post-title", "Como começar com dados abertos?");
      await anaPage.selectOption("#post-kind", "QUESTION");
      await anaPage.fill("#post-body", anaBody);
      await anaPage.getByRole("button", { name: "Publicar" }).click();
      await expect(anaPage.getByText("Publicação criada.")).toBeVisible();

      await expect
        .poll(async () => prisma.post.count({ where: { body: anaBody } }), {
          message: "publicação da Ana no banco",
        })
        .toBe(1);
      anaPostId = (await prisma.post.findFirstOrThrow({ where: { body: anaBody } })).id;
    });

    await test.step("professor curte, comenta e segue Ana", async () => {
      await open(profPage, "/inicio");
      await expect(profPage.getByText(anaBody).first()).toBeVisible();

      const anaArticle = profPage.locator("article").filter({ hasText: anaBody }).first();
      await anaArticle.getByRole("button", { name: /Curtir/ }).click();
      await expect
        .poll(
          async () =>
            prisma.postLike.count({ where: { postId: anaPostId, userId: prof.id } }),
          { message: "curtida registrada" },
        )
        .toBe(1);

      await anaArticle.getByRole("link", { name: /Comentar/ }).click();
      await profPage.waitForURL(new RegExp(`/publicacao/${anaPostId}`));
      await profPage
        .getByLabel("Seu comentário")
        .fill("Muito boa pergunta, Ana. Comece pelo portal de dados abertos.");
      await profPage.getByRole("button", { name: "Comentar" }).click();
      await expect(profPage.getByText("Comentário publicado.")).toBeVisible();
      await expect
        .poll(async () => prisma.comment.count({ where: { postId: anaPostId } }), {
          message: "comentário registrado",
        })
        .toBe(1);

      await profPage.getByRole("link", { name: "Ana Ribeiro" }).first().click();
      await profPage.waitForURL(`**/pessoas/${ana.id}`);
      await profPage.getByRole("button", { name: "Seguir" }).click();
      await expect
        .poll(
          async () =>
            prisma.follow.count({
              where: { followerId: prof.id, followingId: ana.id },
            }),
          { message: "follow registrado" },
        )
        .toBe(1);
      await expect(profPage.getByText(/1 seguidor/).first()).toBeVisible();
    });

    await test.step("Ana recebe e lê as notificações", async () => {
      await open(anaPage, "/notificacoes");
      const notifText = (await anaPage.textContent("body")) ?? "";
      expect(notifText).toContain("curtiu sua publicação");
      expect(notifText).toContain("comentou na sua publicação");
      expect(notifText).toContain("começou a seguir você");

      const unreadBefore = await prisma.notification.count({
        where: { userId: ana.id, readAt: null },
      });
      expect(unreadBefore).toBeGreaterThanOrEqual(3);

      await anaPage.getByRole("button", { name: "Marcar todas como lidas" }).click();
      await expect
        .poll(
          async () =>
            prisma.notification.count({ where: { userId: ana.id, readAt: null } }),
          { message: "notificações marcadas como lidas" },
        )
        .toBe(0);
    });

    await test.step("Ana salva a publicação e a encontra em /salvos", async () => {
      await open(anaPage, "/inicio");
      const anaArticle = anaPage.locator("article").filter({ hasText: anaBody }).first();
      await anaArticle.getByRole("button", { name: "Salvar" }).click();
      await expect
        .poll(
          async () =>
            prisma.savedPost.count({ where: { postId: anaPostId, userId: ana.id } }),
          { message: "publicação salva" },
        )
        .toBe(1);

      await open(anaPage, "/salvos");
      expect((await anaPage.textContent("body")) ?? "").toContain(anaBody);
    });

    await test.step("calendário: cria, lista e remove um prazo privado", async () => {
      const title = "Entrega do trabalho de cálculo";
      await open(anaPage, "/calendario");
      await anaPage.fill("#event-title", title);
      await anaPage.selectOption("#event-kind", "DEADLINE");
      await anaPage.fill("#event-starts-at", "2026-12-10T14:30");
      await anaPage.getByRole("button", { name: "Adicionar ao calendário" }).click();
      await expect(anaPage.getByText("Adicionado ao calendário.")).toBeVisible();
      await expect(anaPage.getByText(title)).toBeVisible();
      await expect
        .poll(
          async () =>
            prisma.calendarEvent.count({ where: { userId: ana.id, title } }),
          { message: "prazo persistido" },
        )
        .toBe(1);

      await anaPage.getByRole("button", { name: `Remover ${title}` }).click();
      await expect(anaPage.getByText(title)).toHaveCount(0);
      await expect
        .poll(
          async () =>
            prisma.calendarEvent.count({ where: { userId: ana.id, title } }),
          { message: "prazo removido" },
        )
        .toBe(0);
    });

    await test.step("competências: registra e aparece como autodeclarada no perfil público", async () => {
      await open(anaPage, "/desenvolvimento");
      await anaPage.selectOption("#skill-key", "PYTHON");
      await anaPage.selectOption("#skill-level", "INTERMEDIATE");
      await anaPage.fill(
        "#skill-description",
        "Curso introdutório e projetos de análise de dados.",
      );
      await anaPage.getByRole("button", { name: "Adicionar competência" }).click();
      await expect(anaPage.getByText("Competência adicionada.")).toBeVisible();
      await expect(anaPage.locator("li").filter({ hasText: "Python" }).first()).toBeVisible();
      await expect
        .poll(
          async () =>
            prisma.userSkill.count({ where: { userId: ana.id, skillKey: "PYTHON" } }),
          { message: "competência persistida" },
        )
        .toBe(1);

      // O perfil público respeita a visibilidade padrão (membros autenticados).
      await open(profPage, `/pessoas/${ana.id}`);
      await expect(profPage.locator("li").filter({ hasText: "Python" }).first()).toBeVisible();
      await expect(profPage.getByText("Autodeclarada").first()).toBeVisible();
    });

    await test.step("validação: Ana convida o professor e ele valida a competência", async () => {
      const skill = await prisma.userSkill.findFirstOrThrow({
        where: { userId: ana.id, skillKey: "PYTHON" },
      });

      await open(anaPage, "/desenvolvimento");
      await anaPage.selectOption("#validation-skill", skill.id);
      await anaPage.selectOption("#validation-teacher", prof.id);
      await anaPage.fill(
        "#validation-message",
        "Usei Python no projeto de análise de dados do curso.",
      );
      await anaPage.getByRole("button", { name: "Convidar professor" }).click();
      await expect(anaPage.getByText(`Convite enviado para ${prof.displayName}.`)).toBeVisible();
      await expect
        .poll(
          async () =>
            prisma.skillValidation.count({
              where: { userSkillId: skill.id, teacherId: prof.id, status: "PENDING" },
            }),
          { message: "convite de validação persistido" },
        )
        .toBe(1);

      // O professor só vê o convite na própria fila.
      await open(profPage, "/validacoes");
      await expect(profPage.getByText("Python").first()).toBeVisible();
      await expect(
        profPage.getByText("Usei Python no projeto de análise de dados do curso."),
      ).toBeVisible();
      await profPage.getByLabel("Observação").fill("Projeto conferido; nível compatível.");
      await profPage.getByRole("button", { name: "Validar competência" }).click();
      // O card pendente sai da fila; a decisão aparece no histórico da página.
      await expect(profPage.getByText("0 pendente(s)")).toBeVisible();
      await expect(profPage.getByText("Projeto conferido; nível compatível.")).toBeVisible();
      await expect
        .poll(
          async () =>
            (
              await prisma.userSkill.findUniqueOrThrow({ where: { id: skill.id } })
            ).status,
          { message: "competência marcada como validada" },
        )
        .toBe("VALIDATED");

      const validated = await prisma.userSkill.findUniqueOrThrow({ where: { id: skill.id } });
      expect(validated.validatedById).toBe(prof.id);
      expect(validated.validatedAt).not.toBeNull();

      // Ana é avisada e vê quem validou no passaporte.
      await open(anaPage, "/notificacoes");
      expect((await anaPage.textContent("body")) ?? "").toContain(
        "validou uma competência do seu passaporte",
      );

      await open(anaPage, "/desenvolvimento");
      await expect(anaPage.getByText("Validada", { exact: true }).first()).toBeVisible();
      await expect(anaPage.getByText(prof.displayName).first()).toBeVisible();

      // O perfil público mostra a validação e o professor responsável.
      await open(profPage, `/pessoas/${ana.id}`);
      await expect(profPage.getByText("Validada", { exact: true }).first()).toBeVisible();
      await expect(profPage.getByText(/Validada por/).first()).toBeVisible();
    });

    await test.step("comprovação: anexa link e aparece no perfil público", async () => {
      const skill = await prisma.userSkill.findFirstOrThrow({
        where: { userId: ana.id, skillKey: "PYTHON" },
      });

      await open(anaPage, "/desenvolvimento");
      await anaPage
        .locator("summary")
        .filter({ hasText: "Anexar comprovação" })
        .first()
        .click();
      const evidenceForm = anaPage.locator('form:has(input[name="skillId"])');
      await evidenceForm.getByLabel("Título da comprovação").fill("Certificado de Python básico");
      await evidenceForm.getByLabel("Link").fill("https://exemplo.org/certificado-python");
      await evidenceForm.getByLabel("Tipo").selectOption("CERTIFICATE");
      await evidenceForm.getByRole("button", { name: "Anexar comprovação" }).click();
      await expect(anaPage.getByText("Comprovação anexada.")).toBeVisible();
      await expect
        .poll(
          async () => prisma.skillEvidence.count({ where: { userSkillId: skill.id } }),
          { message: "comprovação persistida" },
        )
        .toBe(1);

      const evidence = await prisma.skillEvidence.findFirstOrThrow({
        where: { userSkillId: skill.id },
      });
      expect(evidence.kind).toBe("CERTIFICATE");

      await open(profPage, `/pessoas/${ana.id}`);
      const evidenceLink = profPage.getByRole("link", { name: "Certificado de Python básico" });
      await expect(evidenceLink).toBeVisible();
      await expect(evidenceLink).toHaveAttribute(
        "href",
        "https://exemplo.org/certificado-python",
      );
    });

    await test.step("competência validada pode ser removida junto com o histórico", async () => {
      await open(anaPage, "/desenvolvimento");
      const skillItem = anaPage.locator("li").filter({ hasText: "Python" }).first();
      await skillItem.getByRole("button", { name: "Remover", exact: true }).click();
      await expect(anaPage.locator("li").filter({ hasText: "Python" })).toHaveCount(0);
      await expect
        .poll(
          async () => prisma.userSkill.count({ where: { userId: ana.id } }),
          { message: "competência removida" },
        )
        .toBe(0);
      await expect
        .poll(
          async () => prisma.skillValidation.count({ where: { teacherId: prof.id } }),
          { message: "convites removidos em cascata" },
        )
        .toBe(0);
      await expect
        .poll(
          async () => prisma.skillEvidence.count({ where: { userSkill: { userId: ana.id } } }),
          { message: "comprovações removidas em cascata" },
        )
        .toBe(0);
    });

    await test.step("portfólio: registra curso, certificado e conquista e respeita a privacidade", async () => {
      const courseTitle = "Curso de análise de dados";
      const certificateTitle = "Certificado de Python";
      const achievementTitle = "Menção honrosa na feira de ciências";

      await open(anaPage, "/desenvolvimento");
      const addItem = async (input: {
        kind: string;
        title: string;
        issuer: string;
        date: string;
        url?: string;
        description?: string;
      }) => {
        await anaPage.selectOption("#portfolio-kind", input.kind);
        await anaPage.fill("#portfolio-title", input.title);
        await anaPage.fill("#portfolio-issuer", input.issuer);
        await anaPage.fill("#portfolio-date", input.date);
        await anaPage.fill("#portfolio-url", input.url ?? "");
        await anaPage.fill("#portfolio-description", input.description ?? "");
        await anaPage.getByRole("button", { name: "Adicionar ao portfólio" }).click();
        await expect
          .poll(
            async () =>
              prisma.portfolioItem.count({ where: { userId: ana.id, title: input.title } }),
            { message: `item persistido: ${input.title}` },
          )
          .toBe(1);
        // O formulário limpa só depois da resposta; evita preencher o próximo
        // item enquanto o reset do anterior ainda está pendente.
        await expect(anaPage.locator("#portfolio-title")).toHaveValue("");
        await expect(anaPage.getByText("Item adicionado ao portfólio.")).toBeVisible();
      };

      await addItem({
        kind: "COURSE",
        title: courseTitle,
        issuer: "Instituto Aberto",
        date: "2026-08-15",
        url: "https://exemplo.org/curso-dados",
        description: "Quarenta horas de aulas e um projeto final com dados públicos.",
      });
      await addItem({
        kind: "CERTIFICATE",
        title: certificateTitle,
        issuer: "Escola Técnica Central",
        date: "2026-09-02",
        url: "https://exemplo.org/certificado-python",
      });
      await addItem({
        kind: "ACHIEVEMENT",
        title: achievementTitle,
        issuer: "Feira Regional de Ciências",
        date: "2025-11-20",
      });

      await expect
        .poll(
          async () => prisma.portfolioItem.count({ where: { userId: ana.id } }),
          { message: "itens do portfólio persistidos" },
        )
        .toBe(3);

      const course = await prisma.portfolioItem.findFirstOrThrow({
        where: { userId: ana.id, title: courseTitle },
      });
      expect(course.kind).toBe("COURSE");
      expect(course.issuer).toBe("Instituto Aberto");
      expect(course.url).toBe("https://exemplo.org/curso-dados");
      expect(course.completedAt?.toISOString().slice(0, 10)).toBe("2026-08-15");

      // O perfil público mostra os três tipos e o link da comprovação.
      await open(profPage, `/pessoas/${ana.id}`);
      await expect(
        profPage.getByRole("link", { name: courseTitle }),
      ).toHaveAttribute("href", "https://exemplo.org/curso-dados");
      await expect(profPage.getByText("Certificado", { exact: true }).first()).toBeVisible();
      await expect(profPage.getByText(achievementTitle).first()).toBeVisible();

      // Privacidade por campo: portfólio privado não chega ao perfil público.
      await open(anaPage, "/configuracoes");
      await anaPage.getByLabel("Visibilidade de Portfólio").selectOption("PRIVATE");
      await anaPage.getByRole("button", { name: "Salvar privacidade" }).click();
      await expect(anaPage.getByText("Preferências de privacidade salvas.")).toBeVisible();

      await open(profPage, `/pessoas/${ana.id}`);
      await expect(profPage.getByText("Itens restritos.")).toBeVisible();
      await expect(profPage.getByText(courseTitle)).toHaveCount(0);

      await open(anaPage, "/configuracoes");
      await anaPage.getByLabel("Visibilidade de Portfólio").selectOption("MEMBERS");
      await anaPage.getByRole("button", { name: "Salvar privacidade" }).click();
      await expect(anaPage.getByText("Preferências de privacidade salvas.")).toBeVisible();

      await open(profPage, `/pessoas/${ana.id}`);
      await expect(profPage.getByRole("link", { name: courseTitle })).toBeVisible();

      // A pessoa dona remove um item; os demais permanecem.
      await open(anaPage, "/desenvolvimento");
      const achievementItem = anaPage
        .locator("li")
        .filter({ hasText: achievementTitle })
        .first();
      await achievementItem.getByRole("button", { name: "Remover", exact: true }).click();
      await expect(anaPage.getByText(achievementTitle)).toHaveCount(0);
      await expect
        .poll(
          async () => prisma.portfolioItem.count({ where: { userId: ana.id } }),
          { message: "item do portfólio removido" },
        )
        .toBe(2);
    });

    await test.step("projeto: Ana cria, professor participa, tarefa e marco são concluídos, arquivo privado é baixado e o projeto aparece nos dois perfis", async () => {
      const projectTitle = "Mapa de dados abertos da cidade";
      const taskTitle = "Levantar bases públicas";
      const milestoneTitle = "Primeira versão do mapa publicada";
      const fileName = "fontes-abertas.csv";

      await open(anaPage, "/projetos");
      await anaPage.fill("#project-title", projectTitle);
      await anaPage.fill(
        "#project-description",
        "Reunir bases públicas da cidade em um mapa simples e documentar as fontes usadas.",
      );
      await anaPage.getByRole("button", { name: "Criar projeto" }).click();
      await anaPage.waitForURL(/\/projetos\/[a-z0-9]+$/);

      const project = await prisma.project.findFirstOrThrow({
        where: { ownerId: ana.id, title: projectTitle },
      });
      expect(project.status).toBe("OPEN");
      await expect
        .poll(
          async () => prisma.projectMember.count({ where: { projectId: project.id } }),
          { message: "criador entra como participante" },
        )
        .toBe(1);

      await anaPage.fill("#task-title", taskTitle);
      await anaPage.fill("#task-due-at", "2026-12-20");
      await anaPage.getByRole("button", { name: "Adicionar tarefa" }).click();
      await expect(anaPage.locator("#task-title")).toHaveValue("");
      await expect
        .poll(
          async () => prisma.projectTask.count({ where: { projectId: project.id } }),
          { message: "tarefa persistida" },
        )
        .toBe(1);
      const task = await prisma.projectTask.findFirstOrThrow({
        where: { projectId: project.id, title: taskTitle },
      });
      expect(task.dueAt?.toISOString().slice(0, 10)).toBe("2026-12-20");

      await anaPage.fill("#milestone-title", milestoneTitle);
      await anaPage.fill(
        "#milestone-description",
        "Mapa publicado com as fontes documentadas e revisadas pela turma.",
      );
      await anaPage.fill("#milestone-due-at", "2027-01-15");
      await anaPage.getByRole("button", { name: "Adicionar marco" }).click();
      await expect(anaPage.locator("#milestone-title")).toHaveValue("");
      await expect
        .poll(
          async () => prisma.projectMilestone.count({ where: { projectId: project.id } }),
          { message: "marco persistido" },
        )
        .toBe(1);
      const milestone = await prisma.projectMilestone.findFirstOrThrow({
        where: { projectId: project.id, title: milestoneTitle },
      });
      expect(milestone.dueAt?.toISOString().slice(0, 10)).toBe("2027-01-15");

      await anaPage.setInputFiles("#project-file", {
        name: fileName,
        mimeType: "text/csv",
        buffer: Buffer.from("nome,fonte\nEscolas,censo-escolar\n", "utf8"),
      });
      await anaPage.getByRole("button", { name: "Enviar arquivo" }).click();
      await expect(anaPage.getByText("Arquivo enviado.")).toBeVisible();
      await expect
        .poll(
          async () => prisma.projectFile.count({ where: { projectId: project.id } }),
          { message: "arquivo registrado" },
        )
        .toBe(1);
      const file = await prisma.projectFile.findFirstOrThrow({
        where: { projectId: project.id, name: fileName },
      });
      expect(file.size).toBeGreaterThan(0);
      expect(file.mimeType).toBe("text/csv; charset=utf-8");

      // Antes de entrar, o professor vê a descrição, mas não tarefas, marcos ou arquivos.
      const fileUrl = `/api/projetos/${project.id}/arquivos/${file.id}`;
      await open(profPage, `/projetos/${project.id}`);
      await expect(profPage.getByRole("button", { name: "Concluir projeto" })).toHaveCount(0);
      await expect(profPage.getByText(taskTitle)).toHaveCount(0);
      await expect(profPage.getByText(milestoneTitle)).toHaveCount(0);
      await expect(profPage.getByText(fileName)).toHaveCount(0);
      await expect(
        profPage.getByText("Tarefas e prazos são visíveis apenas para participantes do projeto."),
      ).toBeVisible();
      expect((await profPage.request.get(fileUrl)).status()).toBe(404);
      await profPage.getByRole("button", { name: "Participar do projeto" }).click();
      await expect
        .poll(
          async () => prisma.projectMember.count({ where: { projectId: project.id } }),
          { message: "professor entrou no projeto" },
        )
        .toBe(2);
      await expect
        .poll(
          async () =>
            (await prisma.project.findUniqueOrThrow({ where: { id: project.id } })).status,
          { message: "primeira adesão move o projeto para em andamento" },
        )
        .toBe("IN_PROGRESS");

      await open(profPage, `/projetos/${project.id}`);
      await expect(profPage.getByText(taskTitle, { exact: true })).toBeVisible();
      await expect(profPage.getByText(milestoneTitle, { exact: true })).toBeVisible();
      await expect(profPage.getByRole("link", { name: fileName })).toBeVisible();

      // Participante baixa o arquivo privado pelo endpoint autenticado.
      const download = await profPage.request.get(fileUrl);
      expect(download.status()).toBe(200);
      expect(await download.text()).toContain("censo-escolar");

      await profPage.getByRole("button", { name: `Concluir tarefa: ${taskTitle}` }).click();
      await expect
        .poll(
          async () =>
            (
              await prisma.projectTask.findUniqueOrThrow({ where: { id: task.id } })
            ).done,
          { message: "tarefa concluída pelo participante" },
        )
        .toBe(true);

      await profPage.getByRole("button", { name: `Concluir marco: ${milestoneTitle}` }).click();
      await expect
        .poll(
          async () =>
            (
              await prisma.projectMilestone.findUniqueOrThrow({
                where: { id: milestone.id },
              })
            ).done,
          { message: "marco concluído pelo participante" },
        )
        .toBe(true);

      // Só o criador conclui o projeto.
      await open(anaPage, `/projetos/${project.id}`);
      await expect(anaPage.getByText(taskTitle, { exact: true })).toBeVisible();
      await expect(anaPage.getByText(milestoneTitle, { exact: true })).toBeVisible();
      await expect(anaPage.getByRole("link", { name: fileName })).toBeVisible();
      await anaPage.getByRole("button", { name: "Concluir projeto" }).click();
      await expect
        .poll(
          async () => {
            const updated = await prisma.project.findUniqueOrThrow({ where: { id: project.id } });
            return updated.status === "COMPLETED" && Boolean(updated.completedAt);
          },
          { message: "projeto concluído pelo criador" },
        )
        .toBe(true);

      await open(profPage, `/pessoas/${ana.id}`);
      await expect(profPage.getByRole("link", { name: projectTitle })).toBeVisible();

      await open(anaPage, `/pessoas/${prof.id}`);
      await expect(anaPage.getByRole("link", { name: projectTitle })).toBeVisible();
    });

    await test.step("currículo: personaliza, exporta PDF e respeita as seções escolhidas", async () => {
      const objective = "Busco minha primeira experiência em análise de dados.";

      await open(anaPage, "/curriculo");
      await expect(anaPage.getByText(ana.displayName).first()).toBeVisible();
      await anaPage.fill("#resume-objective", objective);
      await anaPage.uncheck('input[name="includePortfolio"]');
      await anaPage.getByRole("button", { name: "Salvar currículo" }).click();
      await expect(anaPage.getByText("Currículo atualizado.")).toBeVisible();

      await expect
        .poll(
          async () =>
            (await prisma.resume.findUnique({ where: { userId: ana.id } }))?.objective ?? null,
          { message: "objetivo do currículo persistido" },
        )
        .toBe(objective);
      const resume = await prisma.resume.findUniqueOrThrow({ where: { userId: ana.id } });
      expect(resume.includePortfolio).toBe(false);

      // A rota gera o PDF apenas para a sessão e nunca em cache.
      const pdf = await anaPage.request.get("/api/curriculo/pdf");
      expect(pdf.status()).toBe(200);
      expect(pdf.headers()["content-type"]).toBe("application/pdf");
      expect(pdf.headers()["cache-control"]).toContain("no-store");
      expect((await pdf.body()).subarray(0, 5).toString("latin1")).toBe("%PDF-");

      const anonymous = await browser.newContext();
      const anonymousPdf = await anonymous.request.get("/api/curriculo/pdf");
      expect(anonymousPdf.status()).toBe(401);
      await anonymous.close();

      // A prévia usa o mesmo objetivo salvo e omite o portfólio desmarcado.
      await open(anaPage, "/curriculo");
      await expect(anaPage.getByText(objective).first()).toBeVisible();
      await expect(anaPage.getByText("Curso de análise de dados")).toHaveCount(0);
    });

    let reportId = "";
    await test.step("Ana denuncia a publicação do professor", async () => {
      await open(profPage, "/inicio");
      await profPage.fill("#post-title", "Material de estudo");
      await profPage.selectOption("#post-kind", "MATERIAL");
      await profPage.fill("#post-body", profBody);
      await profPage.getByRole("button", { name: "Publicar" }).click();
      await expect(profPage.getByText("Publicação criada.")).toBeVisible();

      await expect
        .poll(async () => prisma.post.count({ where: { body: profBody } }), {
          message: "publicação do professor no banco",
        })
        .toBe(1);
      profPostId = (await prisma.post.findFirstOrThrow({ where: { body: profBody } })).id;

      await open(anaPage, `/publicacao/${profPostId}`);
      await anaPage.locator("summary").filter({ hasText: "Denunciar" }).first().click();
      await anaPage.selectOption('select[name="reason"]', "SPAM");
      await anaPage.getByRole("button", { name: "Enviar denúncia" }).click();
      await expect(anaPage.getByText("Denúncia registrada")).toBeVisible();

      const report = await prisma.report.findFirstOrThrow({
        where: { targetId: profPostId, status: "OPEN" },
      });
      reportId = report.id;
      expect(report.reason).toBe("SPAM");
    });

    await test.step("comunidade: não membro não vê, membro vê e o dono é notificado", async () => {
      await open(profPage, "/comunidades");
      await profPage.fill("#community-name", "Estudo de Cálculo");
      await profPage.fill(
        "#community-description",
        "Comunidade de verificação para estudar cálculo em conjunto.",
      );
      await profPage.fill("#community-rules", "Respeito e colaboração.");
      await profPage.getByRole("button", { name: "Criar comunidade" }).click();
      await profPage.waitForURL("**/comunidades/estudo-de-calculo");

      const community = await prisma.community.findUniqueOrThrow({
        where: { slug: "estudo-de-calculo" },
      });

      await profPage.fill("#post-body", communityBody);
      await profPage.getByRole("button", { name: "Publicar" }).click();
      await expect(profPage.getByText("Publicado na comunidade.")).toBeVisible();

      await open(anaPage, "/comunidades/estudo-de-calculo");
      expect((await anaPage.textContent("body")) ?? "").not.toContain(communityBody);

      await anaPage.getByRole("button", { name: "Participar da comunidade" }).click();
      await expect(anaPage.getByText(communityBody).first()).toBeVisible();
      await expect
        .poll(
          async () =>
            prisma.communityMember.count({
              where: { communityId: community.id, userId: ana.id },
            }),
          { message: "participação persistida" },
        )
        .toBe(1);

      await open(profPage, "/notificacoes");
      expect((await profPage.textContent("body")) ?? "").toContain(
        "entrou na comunidade Estudo de Cálculo",
      );
    });

    await test.step("conversas: membros trocam mensagens e o dono modera", async () => {
      const profMessage = "Verificação Fase 2 — mensagem do professor na conversa.";
      const anaMessage = "Verificação Fase 2 — resposta da Ana na conversa.";

      await open(profPage, "/comunidades/estudo-de-calculo");
      await profPage.getByLabel("Mensagem para a comunidade").fill(profMessage);
      await profPage.getByRole("button", { name: "Enviar", exact: true }).click();
      await expect(profPage.locator("li").filter({ hasText: profMessage })).toBeVisible();

      await open(anaPage, "/comunidades/estudo-de-calculo");
      await expect(anaPage.locator("li").filter({ hasText: profMessage })).toBeVisible();
      await anaPage.getByLabel("Mensagem para a comunidade").fill(anaMessage);
      await anaPage.getByRole("button", { name: "Enviar", exact: true }).click();
      await expect(anaPage.locator("li").filter({ hasText: anaMessage })).toBeVisible();
      await expect
        .poll(
          async () =>
            prisma.communityMessage.count({
              where: { body: { in: [profMessage, anaMessage] }, deletedAt: null },
            }),
          { message: "mensagens persistidas" },
        )
        .toBe(2);

      // O dono da comunidade remove a mensagem da Ana.
      await open(profPage, "/comunidades/estudo-de-calculo");
      const anaMessageItem = profPage.locator("li").filter({ hasText: anaMessage }).first();
      await anaMessageItem.getByRole("button", { name: /Remover/ }).click();
      await expect(profPage.locator("li").filter({ hasText: anaMessage })).toHaveCount(0);
      await expect
        .poll(
          async () =>
            (
              await prisma.communityMessage.findFirstOrThrow({ where: { body: anaMessage } })
            ).deletedAt !== null,
          { message: "mensagem removida com exclusão lógica" },
        )
        .toBe(true);
      await expect
        .poll(
          async () =>
            prisma.notification.count({
              where: { userId: ana.id, type: "MESSAGE_REMOVED" },
            }),
          { message: "autora avisada da remoção" },
        )
        .toBe(1);
    });

    await test.step("perfil privado some da busca e bloqueia acesso direto", async () => {
      await open(profPage, "/configuracoes");
      await profPage.getByLabel("Visibilidade de Perfil").selectOption("PRIVATE");
      await profPage.getByRole("button", { name: "Salvar privacidade" }).click();
      await expect(profPage.getByText("Preferências de privacidade salvas.")).toBeVisible();

      await open(anaPage, "/explorar?q=Marcos");
      await expect(anaPage.locator(`a[href="/pessoas/${prof.id}"]`)).toHaveCount(0);

      await open(anaPage, `/pessoas/${prof.id}`);
      expect((await anaPage.textContent("body")) ?? "").toContain("Este perfil é privado");

      await open(profPage, "/configuracoes");
      await profPage.getByLabel("Visibilidade de Perfil").selectOption("MEMBERS");
      await profPage.getByRole("button", { name: "Salvar privacidade" }).click();
      await expect(profPage.getByText("Preferências de privacidade salvas.")).toBeVisible();
    });

    await test.step("admin resolve a denúncia com auditoria; conta comum recebe 404", async () => {
      const uniPage = await uniCtx.newPage();
      await login(uniPage, uni.email);

      await open(uniPage, "/moderacao");
      expect((await uniPage.textContent("body")) ?? "").toContain(profBody);

      await uniPage.getByLabel("Nota da decisão").fill("Conteúdo analisado pela equipe de teste.");
      await uniPage.getByRole("button", { name: "Marcar como resolvida" }).click();
      await expect(uniPage.getByText("0 aberta(s)")).toBeVisible();
      await expect
        .poll(
          async () => (await prisma.report.findUniqueOrThrow({ where: { id: reportId } })).status,
          { message: "denúncia resolvida no banco" },
        )
        .toBe("RESOLVED");

      const reviewed = await prisma.report.findUniqueOrThrow({ where: { id: reportId } });
      expect(reviewed.resolvedById).toBe(uni.id);
      expect(reviewed.resolvedAt).not.toBeNull();
      await expect(uniPage.getByText("Resolvida", { exact: true })).toBeVisible();
      expect(
        await prisma.auditLog.count({ where: { action: "report.reviewed" } }),
      ).toBeGreaterThanOrEqual(1);

      const forbidden = await open(anaPage, "/moderacao");
      expect(forbidden?.status()).toBe(404);
    });
  } finally {
    await anaCtx.close();
    await profCtx.close();
    await uniCtx.close();
  }
});
