import type { Metadata } from "next";
import Link from "next/link";

import { ResetPasswordForm } from "@/app/(auth)/redefinir-senha/reset-form";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Redefinir senha" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div>
        <h1 className="font-display text-[2.2rem] leading-tight tracking-[-0.015em] text-ink">
          Link inválido
        </h1>
        <Alert variant="warning" className="mt-6">
          Este endereço não contém um token de redefinição. Solicite um novo link.
        </Alert>
        <p className="mt-6 text-[13px]">
          <Link href="/recuperar-senha" className="font-medium text-primary hover:text-primary-hover">
            Solicitar novo link
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-[2.2rem] leading-tight tracking-[-0.015em] text-ink">
        Definir nova senha
      </h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">
        Escolha uma senha nova. Ao concluir, todas as sessões abertas serão encerradas.
      </p>

      <div className="mt-7">
        <ResetPasswordForm token={token} />
      </div>

      <p className="mt-7 text-center text-[13px] text-ink-soft">
        <Link href="/entrar" className="font-medium text-primary hover:text-primary-hover">
          Voltar para o login
        </Link>
      </p>
    </div>
  );
}
