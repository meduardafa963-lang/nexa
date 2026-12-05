import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export const metadata: Metadata = {
  title: "Central de ajuda",
  description: "Dúvidas frequentes sobre conta, privacidade, menores de idade e NEXA AI.",
};

const faqs = [
  {
    question: "Preciso preencher tudo para usar a NEXA?",
    answer:
      "Não. O cadastro pede apenas o essencial. O painel mostra o que falta para o perfil ficar completo, e você avança no seu ritmo.",
  },
  {
    question: "Quem vê as informações do meu perfil?",
    answer:
      "Depende do que você definir em cada campo: público, somente membros autenticados ou somente você. O padrão inicial é restrito, e a localização começa privada.",
  },
  {
    question: "Sou menor de idade. Posso usar?",
    answer:
      "Sim, a partir de 10 anos, com declaração de ciência do responsável legal. Contas de menores têm proteção adicional e não existe mensagem privada individual na plataforma.",
  },
  {
    question: "Por que não consigo enviar mensagens para uma pessoa?",
    answer:
      "Na primeira versão, conversas acontecem apenas dentro de comunidades públicas, com moderação. Isso reduz riscos de assédio e contato inadequado entre adultos e menores.",
  },
  {
    question: "A NEXA AI já está disponível?",
    answer:
      "A integração está planejada para a Fase 5. Enquanto o provedor não estiver configurado, a área informa isso abertamente — não exibimos respostas simuladas.",
  },
  {
    question: "Esqueci minha senha. E agora?",
    answer:
      "Use a opção 'Esqueci minha senha' na tela de entrada. O link é válido por 1 hora e encerra as sessões abertas ao ser usado. Enquanto o envio de e-mail não estiver configurado, o link é exibido na tela e registrado no log do servidor.",
  },
  {
    question: "Como funcionam as oportunidades verificadas?",
    answer:
      "Empresas e instituições passam por análise antes de publicar. Até a aprovação, a organização não aparece como verificada, e a publicação fica bloqueada.",
  },
];

export default function HelpPage() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Logo />
          <div className="flex items-center gap-3">
            <Link href="/" className="text-[12.5px] text-ink-soft hover:text-ink">
              Voltar ao site
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="conteudo" className="mx-auto max-w-3xl px-5 py-14">
        <h1 className="font-display text-4xl tracking-[-0.015em] text-ink">Central de ajuda</h1>
        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-ink-soft">
          Respostas diretas sobre funcionamento, privacidade e o que ainda está em
          desenvolvimento.
        </p>

        <div className="mt-10 divide-y divide-line rounded-card border border-line bg-surface">
          {faqs.map((faq) => (
            <details key={faq.question} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-medium text-ink marker:hidden">
                {faq.question}
                <span
                  aria-hidden
                  className="text-ink-faint transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-soft">{faq.answer}</p>
            </details>
          ))}
        </div>

        <div className="mt-10 rounded-card border border-line bg-surface-muted/60 p-5">
          <h2 className="text-[14px] font-semibold text-ink">Não encontrou o que precisava?</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
            O canal oficial de suporte será publicado antes do lançamento. Durante o
            desenvolvimento, registre o problema diretamente com a equipe do projeto.
          </p>
        </div>
      </main>
    </div>
  );
}
