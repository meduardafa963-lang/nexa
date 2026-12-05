import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { verifyEnrollmentAction } from "@/app/actions/mfa";
import { MfaEnrollmentDetails } from "@/components/auth/mfa-enrollment-details";
import { MfaVerifyForm } from "@/components/auth/mfa-verify-form";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { getMfaChallenge } from "@/lib/auth/mfa";
import { requireUser } from "@/lib/auth/session";
import { decryptSecret } from "@/lib/auth/totp";

export const metadata: Metadata = { title: "Ativar verificação em duas etapas" };

export default async function MfaEnrollmentPage() {
  const user = await requireUser();
  const challenge = await getMfaChallenge();

  if (
    !challenge ||
    challenge.userId !== user.id ||
    challenge.purpose !== "ENROLL" ||
    !challenge.pendingSecretEncrypted
  ) {
    redirect("/configuracoes");
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="Segurança"
        title="Verificação em duas etapas"
        description="Confirme um código do app autenticador para concluir a ativação."
      />

      <Card>
        <CardContent className="pt-5 sm:pt-6">
          <MfaEnrollmentDetails
            secret={decryptSecret(challenge.pendingSecretEncrypted)}
            email={user.email}
          />
          <div className="mt-6 border-t border-line pt-5">
            <MfaVerifyForm action={verifyEnrollmentAction} submitLabel="Ativar verificação" />
          </div>
          <p className="mt-4 text-[11.5px] text-ink-faint">
            A chave só aparece nesta tela e não é guardada em texto legível. Se você sair agora,{" "}
            <Link href="/configuracoes" className="underline underline-offset-2 hover:text-ink">
              volte às configurações
            </Link>{" "}
            e comece de novo.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
