import type { Page } from "@playwright/test";
import type { PrismaClient } from "@prisma/client";

import { currentTotpStep, decryptSecret, totpCode } from "../../lib/auth/totp";

export function currentCode(secret: string): string {
  return totpCode(secret, currentTotpStep());
}

async function storedSecret(prisma: PrismaClient, email: string): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { email },
    select: { id: true },
  });
  const mfa = await prisma.userMfa.findUnique({
    where: { userId: user.id },
    select: { secretEncrypted: true },
  });
  if (!mfa) throw new Error(`Conta ${email} não tem MFA cadastrado no banco de teste.`);
  return decryptSecret(mfa.secretEncrypted);
}

/**
 * Entra como uma conta real e, quando exigido, cumpre a verificação em duas
 * etapas de verdade. Na primeira entrada de uma conta institucional a chave é
 * lida da própria tela de ativação; nas seguintes, é decifrada do banco.
 */
export async function loginWithMfa(
  page: Page,
  prisma: PrismaClient,
  email: string,
  password: string,
): Promise<void> {
  await page.goto("/entrar");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(/\/(inicio|entrar\/verificacao)/);
  await page.waitForLoadState("networkidle");

  if (page.url().includes("/entrar/verificacao")) {
    const enrollmentKey = page.getByTestId("mfa-secret");
    const enrolling = (await enrollmentKey.count()) > 0;

    if (enrolling) {
      const secret = ((await enrollmentKey.textContent()) ?? "").replace(/\s+/g, "");
      if (!secret) throw new Error("Tela de ativação sem chave TOTP.");
      await page.fill("#code", currentCode(secret));
      await page.getByRole("button", { name: "Ativar e entrar" }).click();
      await page.waitForURL(/\/seguranca\/codigos/);
      await page.waitForLoadState("networkidle");
      if ((await page.getByTestId("recovery-code").count()) !== 10) {
        throw new Error("Os 10 códigos de recuperação não foram exibidos.");
      }
      await page.getByRole("button", { name: "Já guardei os códigos" }).click();
    } else {
      const secret = await storedSecret(prisma, email);
      await page.fill("#code", currentCode(secret));
      await page.getByRole("button", { name: "Verificar e entrar" }).click();
    }
  }

  await page.waitForURL("**/inicio");
  await page.waitForLoadState("networkidle");
}
