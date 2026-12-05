import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/app/(auth)/entrar/login-form";
import { Alert } from "@/components/ui/alert";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redefinida?: string }>;
}) {
  const { redefinida } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect("/inicio");

  return (
    <div>
      <h1 className="font-display text-[2.2rem] leading-tight tracking-[-0.015em] text-ink">
        Bem-vindo de volta
      </h1>
      <p className="mt-2 text-[13.5px] text-ink-soft">
        Entre para continuar o seu desenvolvimento.
      </p>

      {redefinida === "1" ? (
        <Alert variant="success" className="mt-6">
          Senha redefinida. Entre com a nova senha — por segurança, outros dispositivos foram
          desconectados.
        </Alert>
      ) : null}

      <div className="mt-7">
        <LoginForm />
      </div>

      <p className="mt-7 text-center text-[13px] text-ink-soft">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-primary hover:text-primary-hover">
          Criar conta gratuita
        </Link>
      </p>
    </div>
  );
}
