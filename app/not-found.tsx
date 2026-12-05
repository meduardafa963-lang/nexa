import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo />
      <p className="mt-10 text-[11.5px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
        Erro 404
      </p>
      <h1 className="mt-3 font-display text-4xl tracking-[-0.015em] text-ink">
        Esta página não existe
      </h1>
      <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-ink-soft">
        O endereço pode ter mudado ou o recurso ainda não foi construído. Nada de conteúdo fictício
        no caminho.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/inicio" className={buttonStyles()}>
          Ir para o painel
        </Link>
        <Link href="/" className={buttonStyles({ variant: "secondary" })}>
          Página inicial
        </Link>
      </div>
    </div>
  );
}
