import { createServer, type Server } from "node:http";

import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

import { loginWithMfa } from "./mfa";

/**
 * Fase 5 — NEXA AI, ponta a ponta.
 *
 * O app roda com AI_BASE_URL apontando para este provedor falso, compatível com
 * OpenAI, iniciado pelo próprio teste. Isso verifica o streaming real, a
 * persistência, o limite diário e o painel de consumo sem depender de chave
 * externa nem simular a resposta dentro da aplicação.
 */

const PASSWORD = "NexaDemo2026";
const prisma = new PrismaClient();

let provider: Server;

const replyChunks = ["Resposta ", "de teste ", "da NEXA AI."];

test.beforeAll(async () => {
  provider = createServer((request, response) => {
    if (request.method !== "POST") {
      response.writeHead(404).end();
      return;
    }

    request.resume();
    request.on("end", () => {
      response.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-store",
        Connection: "keep-alive",
      });
      for (const chunk of replyChunks) {
        response.write(
          `data: ${JSON.stringify({ choices: [{ delta: { content: chunk } }] })}\n\n`,
        );
      }
      response.write(
        `data: ${JSON.stringify({
          choices: [],
          usage: { prompt_tokens: 12, completion_tokens: 8 },
        })}\n\n`,
      );
      response.write("data: [DONE]\n\n");
      response.end();
    });
  });

  await new Promise<void>((resolve) => provider.listen(3199, "127.0.0.1", resolve));
});

test.afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    provider.close((error) => (error ? reject(error) : resolve())),
  );
  await prisma.aiMessage.deleteMany();
  await prisma.aiConversation.deleteMany();
  await prisma.$disconnect();
});

test("nexa ai: streaming real, persistência, limite diário e consumo", async ({ browser }) => {
  const ana = await prisma.user.findUniqueOrThrow({ where: { email: "estudante@nexa.local" } });
  const firstMessage = "Como organizo meus estudos de matemática?";
  const secondMessage = "E quais competências devo desenvolver primeiro?";

  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await loginWithMfa(page, prisma, ana.email, PASSWORD);

    await test.step("chat configurado recebe e transmite a resposta", async () => {
      await page.goto("/nexa-ai");
      await page.waitForLoadState("networkidle");
      await expect(page.getByText("Provedor configurado").first()).toBeVisible();

      await page.getByLabel("Mensagem para a NEXA AI").fill(firstMessage);
      await page.getByRole("button", { name: "Enviar" }).click();

      await expect(page.getByText("Resposta de teste da NEXA AI.")).toBeVisible();
      await expect(page.getByText("1 de 2 mensagens hoje")).toBeVisible();
    });

    await test.step("conversa e tokens ficam registrados no banco", async () => {
      await expect
        .poll(
          async () =>
            prisma.aiConversation.count({ where: { userId: ana.id } }),
          { message: "conversa persistida" },
        )
        .toBe(1);

      const conversation = await prisma.aiConversation.findFirstOrThrow({
        where: { userId: ana.id },
      });
      expect(conversation.title).toBe(firstMessage);

      const assistant = await prisma.aiMessage.findFirstOrThrow({
        where: { conversationId: conversation.id, role: "ASSISTANT" },
      });
      expect(assistant.content).toBe("Resposta de teste da NEXA AI.");
      expect(assistant.promptTokens).toBe(12);
      expect(assistant.completionTokens).toBe(8);
    });

    await test.step("painel de consumo mostra o uso real", async () => {
      await page.goto("/nexa-ai/uso");
      await page.waitForLoadState("networkidle");
      await expect(page.getByText("Consumo da NEXA AI")).toBeVisible();
      await expect(page.getByText("Mensagens enviadas (30 dias)")).toBeVisible();
      await expect(page.getByText("Tokens informados pelo provedor")).toBeVisible();
      await expect(page.getByText(firstMessage).first()).toBeVisible();
    });

    await test.step("limite diário bloqueia a terceira mensagem", async () => {
      await page.goto("/nexa-ai");
      await page.waitForLoadState("networkidle");

      await page.getByLabel("Mensagem para a NEXA AI").fill(secondMessage);
      await page.getByRole("button", { name: "Enviar" }).click();
      await expect(page.getByText("2 de 2 mensagens hoje")).toBeVisible();
      await expect(page.getByText("Você atingiu o limite de 2 mensagens hoje")).toBeVisible();
      await expect(page.getByLabel("Mensagem para a NEXA AI")).toBeDisabled();

      const third = await page.request.post("/api/ai/chat", {
        data: { message: "Mais uma pergunta depois do limite." },
      });
      expect(third.status()).toBe(429);
      expect(await prisma.aiMessage.count({ where: { role: "USER" } })).toBe(2);
    });
  } finally {
    await context.close();
  }
});
