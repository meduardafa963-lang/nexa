import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

import { loginWithMfa } from "./mfa";

/**
 * Fase 4 — oportunidades, ponta a ponta.
 *
 * Usa as contas reais do seed no banco de teste (`nexa_test`): a empresa envia a
 * organização para análise, a universidade (admin de teste) aprova, a empresa
 * publica e a estudante se candidata. A elegibilidade e o calendário são
 * conferidos no banco.
 */

const PASSWORD = "NexaDemo2026";
const prisma = new PrismaClient();

/** Empresa e universidade passam pela verificação em duas etapas real. */
async function login(page: Page, email: string) {
  await loginWithMfa(page, prisma, email, PASSWORD);
}

async function open(page: Page, path: string) {
  const response = await page.goto(path);
  await page.waitForLoadState("domcontentloaded");
  return response;
}

test.afterAll(async () => {
  await prisma.opportunityApplication.deleteMany();
  await prisma.savedOpportunity.deleteMany();
  await prisma.opportunity.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.report.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.user.updateMany({ data: { isPlatformAdmin: false } });
  await prisma.$disconnect();
});

test("oportunidades: verificar organização, publicar, filtrar, candidatar e retirar", async ({
  browser,
}) => {
  const ana = await prisma.user.findUniqueOrThrow({ where: { email: "estudante@nexa.local" } });
  const empresa = await prisma.user.findUniqueOrThrow({ where: { email: "empresa@nexa.local" } });
  const uni = await prisma.user.findUniqueOrThrow({ where: { email: "universidade@nexa.local" } });

  await prisma.user.update({ where: { id: uni.id }, data: { isPlatformAdmin: true } });

  const deadline = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
  const legalName = "Instituto Verificação E2E";
  const opportunityTitle = "Bolsa de iniciação científica E2E";
  const message = "Quero participar para aprender pesquisa aplicada.";

  const anaCtx = await browser.newContext();
  const empresaCtx = await browser.newContext();
  const uniCtx = await browser.newContext();
  const anaPage = await anaCtx.newPage();
  const empresaPage = await empresaCtx.newPage();
  const uniPage = await uniCtx.newPage();

  anaPage.on("dialog", (dialog) => dialog.accept());
  empresaPage.on("dialog", (dialog) => dialog.accept());

  try {
    await login(empresaPage, empresa.email);
    await login(uniPage, uni.email);
    await login(anaPage, ana.email);

    await test.step("empresa envia a organização para análise", async () => {
      await open(empresaPage, "/oportunidades/gerenciar");
      await expect(empresaPage.getByText("Publicação bloqueada")).toBeVisible();

      await empresaPage.getByLabel("Nome oficial").fill(legalName);
      await empresaPage
        .getByLabel("Descrição")
        .fill("Organização de pesquisa aplicada que oferece bolsas a estudantes do ensino médio.");
      await empresaPage.getByLabel("Site").fill("https://instituto-e2e.example.org");
      await empresaPage.getByRole("button", { name: "Enviar para análise" }).click();
      await expect(empresaPage.getByText("Dados enviados para análise")).toBeVisible();

      await expect
        .poll(
          async () =>
            (
              await prisma.organization.findUniqueOrThrow({ where: { ownerId: empresa.id } })
            ).status,
          { message: "organização em análise no banco" },
        )
        .toBe("PENDING");
    });

    await test.step("empresa envia comprovação documental privada", async () => {
      await open(empresaPage, "/oportunidades/gerenciar");
      await expect(empresaPage.getByText("Comprovação documental")).toBeVisible();

      await empresaPage
        .getByLabel("Documento comprobatório")
        .setInputFiles({
          name: "estatuto.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n"),
        });
      await empresaPage.getByRole("button", { name: "Enviar documento" }).click();
      await expect(empresaPage.getByText("Documento enviado")).toBeVisible();

      await expect
        .poll(
          async () =>
            prisma.organizationDocument.count({ where: { uploaderId: empresa.id } }),
          { message: "documento persistido" },
        )
        .toBe(1);

      const document = await prisma.organizationDocument.findFirstOrThrow({
        where: { uploaderId: empresa.id },
      });
      expect(document.name).toBe("estatuto.pdf");
      expect(document.status).toBe("PENDING");

      // Dono baixa o próprio documento; outra conta autenticada recebe 404.
      const ownerDownload = await empresaPage.request.get(
        `/api/organizacoes/documentos/${document.id}`,
      );
      expect(ownerDownload.status()).toBe(200);
      expect(ownerDownload.headers()["content-disposition"]).toContain("attachment");

      const foreignDownload = await anaPage.request.get(
        `/api/organizacoes/documentos/${document.id}`,
      );
      expect(foreignDownload.status()).toBe(404);
    });

    await test.step("admin aprova a organização e conta comum recebe 404", async () => {
      const forbidden = await open(anaPage, "/admin/organizacoes");
      expect(forbidden?.status()).toBe(404);

      await open(uniPage, "/admin/organizacoes");
      await expect(uniPage.getByText(legalName)).toBeVisible();
      await expect(uniPage.getByText("estatuto.pdf")).toBeVisible();

      // A equipe confere o documento antes de decidir.
      await uniPage.getByRole("button", { name: "Conferido" }).click();
      await expect
        .poll(
          async () =>
            (await prisma.organizationDocument.findFirstOrThrow()).status,
          { message: "documento conferido no banco" },
        )
        .toBe("APPROVED");

      await uniPage.getByRole("textbox", { name: "Observação", exact: true }).fill("Organização conferida pela equipe de teste.");
      await uniPage.getByRole("button", { name: "Registrar decisão" }).click();

      // O card sai da fila e a decisão passa para "Últimas decisões".
      // Espera a decisão aparecer na fila de revisão; aceita blank temporário em caso de revalidação do card.
      await expect
        .poll(
          async () =>
            (await prisma.organization.findUniqueOrThrow({ where: { ownerId: empresa.id } })).status,
          { message: "organização aprovada no banco" },
        )
        .toBe("APPROVED");

      await expect(uniPage.getByText("0 em análise")).toBeVisible();
      await expect(uniPage.getByText("Últimas decisões")).toBeVisible();
      await expect(uniPage.getByText(legalName)).toBeVisible();
    });

    await test.step("empresa publica a oportunidade após a aprovação", async () => {
      await open(empresaPage, "/oportunidades/gerenciar");
      await expect(empresaPage.getByText("Organização verificada")).toBeVisible();

      await empresaPage.getByLabel("Título").fill(opportunityTitle);
      await empresaPage.getByLabel("Descrição").fill(
        "Bolsa para participar de um projeto de pesquisa com orientação semanal e encontros remotos.",
      );
      await empresaPage.getByLabel("Local").fill("Remoto");
      await empresaPage.getByLabel("Idade mínima").fill("14");
      await empresaPage.getByLabel("Idade máxima").fill("25");
      await empresaPage.getByLabel("Prazo").fill(deadline);
      await empresaPage.getByLabel("Ensino médio").check();
      await empresaPage.getByRole("button", { name: "Publicar oportunidade" }).click();
      await expect(empresaPage.getByText("Oportunidade publicada.")).toBeVisible();

      await expect
        .poll(
          async () => prisma.opportunity.count({ where: { title: opportunityTitle } }),
          { message: "oportunidade publicada no banco" },
        )
        .toBe(1);
    });

    await test.step("estudante encontra, filtra e salva a oportunidade", async () => {
      await prisma.profile.update({
        where: { userId: ana.id },
        data: {
          educationLevel: "ENSINO_MEDIO",
          interests: JSON.stringify(["Pesquisa"]),
        },
      });

      await open(anaPage, "/oportunidades");
      // A lista principal e a seção “Recomendadas” podem renderizar o mesmo card quando
      // o perfil combina — o título é idêntico, então o locator de texto retorna dois
      // elementos. Use o link pelo nome (único na página) para não depender de contagem.
      await expect(anaPage.getByRole("link", { name: opportunityTitle })).toBeVisible();

      // Recomendação explicável: o perfil declara interesse em pesquisa.
      await expect(anaPage.getByText("Recomendadas para você")).toBeVisible();
      await expect(anaPage.getByText("Combina com seu interesse em Pesquisa.")).toBeVisible();

      // Diretório de instituições com busca e filtro encadeado.
      await open(anaPage, "/instituicoes");
      await anaPage.getByLabel("Buscar instituições").fill(legalName);
      await anaPage.getByRole("button", { name: "Buscar", exact: true }).click();
      await expect(anaPage.getByText(legalName)).toBeVisible();
      await anaPage.getByRole("link", { name: "Ver oportunidades desta instituição" }).click();
      await expect(anaPage).toHaveURL(/instituicao=/);
      await expect(anaPage.getByRole("link", { name: opportunityTitle })).toBeVisible();

      await anaPage.getByLabel("Buscar oportunidades").fill("iniciação científica");
      await anaPage.getByRole("button", { name: "Filtrar" }).click();
      await expect(anaPage).toHaveURL(/q=inicia%C3%A7%C3%A3o/);
      await expect(anaPage.getByRole("link", { name: opportunityTitle })).toBeVisible();

      await anaPage.getByRole("link", { name: opportunityTitle }).click();
      await expect(anaPage).toHaveURL(/\/oportunidades\//);
      await anaPage.getByRole("button", { name: "Salvar" }).click();
      await expect(anaPage.getByRole("button", { name: "Salva" })).toBeVisible();

      await open(anaPage, "/oportunidades/acompanhar");
      await expect(anaPage.getByRole("link", { name: opportunityTitle })).toBeVisible();
    });

    await test.step("candidatura exige elegibilidade e entra no calendário", async () => {
      await open(anaPage, "/oportunidades");
      await anaPage.getByRole("link", { name: opportunityTitle }).click();
      await anaPage.getByLabel("Mensagem para a organização").fill(message);
      await anaPage.getByRole("button", { name: "Registrar candidatura" }).click();
      await expect(anaPage.getByText("Candidatura registrada")).toBeVisible();

      const application = await prisma.opportunityApplication.findFirstOrThrow({
        where: { userId: ana.id },
      });
      expect(application.status).toBe("APPLIED");
      expect(application.message).toBe(message);

      const opportunity = await prisma.opportunity.findUniqueOrThrow({
        where: { id: application.opportunityId },
      });
      await expect
        .poll(
          async () =>
            prisma.calendarEvent.count({
              where: {
                userId: ana.id,
                sourceType: "OPPORTUNITY",
                sourceId: opportunity.id,
              },
            }),
          { message: "prazo no calendário da candidata" },
        )
        .toBe(1);
    });

    await test.step("empresa vê a candidatura recebida", async () => {
      await open(empresaPage, "/oportunidades/gerenciar");
      await expect(empresaPage.getByText("Ana Ribeiro")).toBeVisible();
      await expect(empresaPage.getByText(message)).toBeVisible();
    });

    await test.step("retirar a candidatura remove o prazo do calendário", async () => {
      await open(anaPage, "/oportunidades/acompanhar");
      await anaPage.getByRole("button", { name: "Retirar candidatura" }).click();
      await expect
        .poll(
          async () =>
            (
              await prisma.opportunityApplication.findFirstOrThrow({
                where: { userId: ana.id },
              })
            ).status,
          { message: "candidatura retirada no banco" },
        )
        .toBe("WITHDRAWN");
      await expect
        .poll(
          async () =>
            prisma.calendarEvent.count({
              where: { userId: ana.id, sourceType: "OPPORTUNITY" },
            }),
          { message: "evento de prazo removido" },
        )
        .toBe(0);
    });

    await test.step("oportunidade incompatível fica bloqueada na tela", async () => {
      const blocked = await prisma.opportunity.create({
        data: {
          organizationId: (
            await prisma.organization.findUniqueOrThrow({ where: { ownerId: empresa.id } })
          ).id,
          createdById: empresa.id,
          title: "Oportunidade fora da faixa etária E2E",
          description:
            "Oportunidade de teste com idade máxima abaixo da idade da estudante usada na suíte.",
          category: "COURSE",
          modality: "REMOTE",
          educationLevels: JSON.stringify(["ENSINO_MEDIO"]),
          minAge: 10,
          maxAge: 13,
          deadline: new Date(`${deadline}T00:00:00.000Z`),
        },
      });

      await open(anaPage, `/oportunidades/${blocked.id}`);
      await expect(
        anaPage.getByText("Esta oportunidade não está disponível para o seu perfil"),
      ).toBeVisible();
      await expect(
        anaPage.getByRole("button", { name: "Registrar candidatura" }),
      ).toHaveCount(0);
    });

    await test.step("denúncia leva a ocultar e depois restaurar o anúncio", async () => {
      const opportunity = await prisma.opportunity.findFirstOrThrow({
        where: { title: opportunityTitle },
      });

      await open(anaPage, `/oportunidades/${opportunity.id}`);
      await anaPage.locator("summary", { hasText: "Denunciar" }).click();
      await anaPage.getByLabel("Motivo da denúncia").selectOption("MISINFORMATION");
      await anaPage
        .getByLabel("Detalhes da denúncia")
        .fill("As informações do programa parecem inconsistentes.");
      await anaPage.getByRole("button", { name: "Enviar denúncia" }).click();
      await expect(anaPage.getByText("Denúncia registrada")).toBeVisible();

      await expect
        .poll(
          async () =>
            prisma.report.count({
              where: { targetType: "OPPORTUNITY", targetId: opportunity.id },
            }),
          { message: "denúncia registrada no banco" },
        )
        .toBe(1);

      await open(uniPage, "/moderacao");
      await expect(uniPage.getByText(opportunityTitle)).toBeVisible();
      await uniPage.getByRole("button", { name: "Ocultar anúncio" }).click();

      await expect
        .poll(
          async () =>
            (
              await prisma.opportunity.findUniqueOrThrow({ where: { id: opportunity.id } })
            ).hiddenAt !== null,
          { message: "anúncio oculto no banco" },
        )
        .toBe(true);

      await expect
        .poll(
          async () =>
            prisma.notification.count({
              where: { userId: empresa.id, type: "OPPORTUNITY_MODERATED" },
            }),
          { message: "organização notificada" },
        )
        .toBe(1);

      const hiddenForStudent = await open(anaPage, `/oportunidades/${opportunity.id}`);
      expect(hiddenForStudent?.status()).toBe(404);
      await open(anaPage, "/oportunidades");
      await expect(anaPage.getByText(opportunityTitle)).toHaveCount(0);

      await open(empresaPage, "/oportunidades/gerenciar");
      await expect(empresaPage.getByText("Oculta pela moderação").first()).toBeVisible();

      await open(uniPage, "/moderacao");
      await uniPage.getByRole("button", { name: "Restaurar anúncio" }).click();

      await expect
        .poll(
          async () =>
            (
              await prisma.opportunity.findUniqueOrThrow({ where: { id: opportunity.id } })
            ).hiddenAt,
          { message: "anúncio restaurado no banco" },
        )
        .toBeNull();

      await open(anaPage, "/oportunidades");
      await expect(anaPage.getByText(opportunityTitle)).toBeVisible();
    });
  } finally {
    await anaCtx.close();
    await empresaCtx.close();
    await uniCtx.close();
  }
});
