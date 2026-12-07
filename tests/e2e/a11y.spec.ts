import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import { loginWithMfa } from "./mfa";
import { PrismaClient } from "@prisma/client";

const PASSWORD = "NexaDemo2026";
const prisma = new PrismaClient();

async function login(page: Page, email: string) {
  await loginWithMfa(page, prisma, email, PASSWORD);
}

async function axeScan(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  return results;
}

test.afterAll(async () => {
  await prisma.$disconnect();
});

test("acessibilidade: página de entrada sem violações críticas", async ({ page }) => {
  await page.goto("/entrar");
  await page.waitForLoadState("networkidle");
  const results = await axeScan(page);
  expect(results.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
});

test("acessibilidade: páginas autenticadas sem violações críticas", async ({ browser }) => {
  const ana = await prisma.user.findUniqueOrThrow({ where: { email: "estudante@nexa.local" } });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await login(page, ana.email);

  for (const path of ["/inicio", "/premium", "/planos", "/nexa-ai"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await axeScan(page);
    expect(
      results.violations.filter((v) => v.impact === "critical" || v.impact === "serious"),
      `violations on ${path}`,
    ).toEqual([]);
  }

  await ctx.close();
});
