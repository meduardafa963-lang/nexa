import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { dismissRecoveryCodesAction } from "@/app/actions/mfa";
import { Logo } from "@/components/brand/logo";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getMfaChallenge } from "@/lib/auth/mfa";

export const metadata: Metadata = { title: "Códigos de recuperação" };

/**
 * One-time display of the recovery codes generated at enrollment. They are kept
 * on the challenge row only until this screen is acknowledged, then deleted.
 * Without them, losing the authenticator app would lock the account out.
 */
export default async function RecoveryCodesPage({
  searchParams,
}: {
  searchParams: Promise<{ destino?: string }>;
}) {
  const { destino } = await searchParams;
  const target = destino === "/configuracoes" ? "/configuracoes" : "/inicio";

  const challenge = await getMfaChallenge();
  if (!challenge || !challenge.verifiedAt || !challenge.recoveryCodes) {
    redirect(target === "/configuracoes" ? "/configuracoes" : "/entrar");
  }

  let codes: string[] = [];
  try {
    codes = JSON.parse(challenge.recoveryCodes) as string[];
  } catch {
    codes = [];
  }
  if (codes.length === 0) redirect(target);

  return (
    <main id="conteudo" className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-5 py-10">
      <Logo />
      <div className="mt-8">
        <h1 className="font-display text-[2rem] leading-tight tracking-[-0.015em] text-ink">
          Guarde seus códigos de recuperação
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">
          Se você perder o acesso ao app autenticador, cada um destes códigos entra no lugar do
          código de 6 dígitos uma única vez. Guarde-os em um lugar seguro e fora deste navegador.
        </p>

        <Alert variant="warning" title="Esta é a única vez que eles aparecem" className="mt-5">
          A NEXA guarda apenas um resumo criptográfico dos códigos. Não é possível exibi-los de novo.
        </Alert>

        <ul className="mt-5 grid grid-cols-1 gap-2 rounded-card border border-line bg-surface p-5 font-mono text-[15px] text-ink sm:grid-cols-2">
          {codes.map((code) => (
            <li key={code} data-testid="recovery-code" className="tracking-[0.08em]">
              {code}
            </li>
          ))}
        </ul>

        <form action={dismissRecoveryCodesAction} className="mt-6">
          <input type="hidden" name="destino" value={target} />
          <Button type="submit" size="lg" className="w-full">
            Já guardei os códigos
          </Button>
        </form>
      </div>
    </main>
  );
}
