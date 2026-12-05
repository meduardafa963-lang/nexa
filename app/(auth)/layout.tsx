import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

/**
 * Recovery screens must stay reachable while signed in: opening a reset link
 * with an active session is legitimate and revokes the old sessions at the end.
 * Sign-in and sign-up pages handle the "already authenticated" redirect
 * themselves.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.02fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#1a1240] p-10 text-white lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "radial-gradient(38rem 26rem at 20% 0%, rgba(170,93,198,0.35), transparent 65%), radial-gradient(30rem 22rem at 90% 90%, rgba(48,126,192,0.28), transparent 68%)",
          }}
          aria-hidden
        />
        <div className="relative">
          <Logo href="/" className="[&_span:last-child]:text-white" />
        </div>
        <div className="relative max-w-md">
          <p className="font-display text-4xl leading-[1.15] tracking-[-0.015em] text-white/95">
            Seu percurso acadêmico merece ser visto como ele é.
          </p>
          <p className="mt-5 text-[14px] leading-relaxed text-white/65">
            Competências, projetos e conquistas organizados em um portfólio que acompanha você do
            ensino fundamental à pós-graduação.
          </p>
        </div>
        <div className="relative flex items-center gap-3 text-[12px] text-white/45">
          <span>NEXA</span>
          <span aria-hidden>·</span>
          <span>Conecte-se ao seu futuro</span>
        </div>
      </aside>

      <main className="flex flex-col px-5 py-6 sm:px-10 lg:py-8">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/" className="text-[12.5px] text-ink-soft transition-colors hover:text-ink">
              Voltar ao site
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div id="conteudo" className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[27rem]">{children}</div>
        </div>

        <p className="text-center text-[11.5px] text-ink-faint">
          Ao continuar, você concorda com os{" "}
          <Link href="/legal/termos" className="underline decoration-line-strong underline-offset-2 hover:text-ink">
            Termos de uso
          </Link>{" "}
          e a{" "}
          <Link href="/legal/privacidade" className="underline decoration-line-strong underline-offset-2 hover:text-ink">
            Política de privacidade
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
