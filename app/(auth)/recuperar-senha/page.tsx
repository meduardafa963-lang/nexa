import type { Metadata } from "next";
import Link from "next/link";

import { ForgotPasswordForm } from "@/app/(auth)/recuperar-senha/forgot-form";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function ForgotPasswordPage() {
  return (
    <div>
      <h1 className="font-display text-[2.2rem] leading-tight tracking-[-0.015em] text-ink">
        Recuperar acesso
      </h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">
        Informe o e-mail da sua conta e geraremos um link de redefinição válido por 1 hora.
      </p>

      <div className="mt-7">
        <ForgotPasswordForm />
      </div>

      <p className="mt-7 text-center text-[13px] text-ink-soft">
        <Link href="/entrar" className="font-medium text-primary hover:text-primary-hover">
          Voltar para o login
        </Link>
      </p>
    </div>
  );
}
