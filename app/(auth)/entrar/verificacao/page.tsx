import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { cancelMfaChallengeAction, verifyLoginMfaAction } from "@/app/actions/mfa";
import { MfaEnrollmentDetails } from "@/components/auth/mfa-enrollment-details";
import { MfaVerifyForm } from "@/components/auth/mfa-verify-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getMfaChallenge, isMfaRequired } from "@/lib/auth/mfa";
import { decryptSecret } from "@/lib/auth/totp";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Verificação em duas etapas" };

export default async function MfaChallengePage() {
  const challenge = await getMfaChallenge();
  if (!challenge) redirect("/entrar");

  const user = await prisma.user.findUnique({
    where: { id: challenge.userId },
    select: { email: true, accountType: true, isPlatformAdmin: true },
  });
  if (!user) redirect("/entrar");

  const enrolling =
    challenge.purpose === "ENROLL" && Boolean(challenge.pendingSecretEncrypted);
  const required = isMfaRequired(user);

  return (
    <div>
      <h1 className="font-display text-[2.2rem] leading-tight tracking-[-0.015em] text-ink">
        {enrolling ? "Ative a verificação em duas etapas" : "Confirme que é você"}
      </h1>
      <p className="mt-2 text-[13.5px] text-ink-soft">
        {enrolling
          ? required
            ? "Contas administrativas e institucionais exigem um segundo fator. Isso leva menos de um minuto."
            : "Adicione um segundo fator à sua conta para entrar com mais segurança."
          : "Além da senha, informe o código do seu app autenticador."}
      </p>

      {required ? (
        <Alert variant="info" className="mt-5">
          Sua conta é administrativa ou institucional e{" "}
          {enrolling ? "precisa ativar" : "usa"} verificação em duas etapas.
        </Alert>
      ) : null}

      {enrolling && challenge.pendingSecretEncrypted ? (
        <div className="mt-6">
          <MfaEnrollmentDetails
            secret={decryptSecret(challenge.pendingSecretEncrypted)}
            email={user.email}
          />
        </div>
      ) : null}

      <div className="mt-7">
        <MfaVerifyForm
          action={verifyLoginMfaAction}
          submitLabel={enrolling ? "Ativar e entrar" : "Verificar e entrar"}
        />
      </div>

      <form action={cancelMfaChallengeAction} className="mt-4 flex justify-center">
        <Button type="submit" variant="ghost" size="sm">
          Cancelar e voltar
        </Button>
      </form>
    </div>
  );
}
