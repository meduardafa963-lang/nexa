import { Coins, ShieldCheck, Sparkles } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "NEXA Premium" };

const principles = [
  "Segurança, privacidade e aprendizagem essencial nunca ficam atrás de pagamento.",
  "Dados pessoais não são vendidos, em nenhum plano.",
  "O plano gratuito continua útil: perfil, desenvolvimento, comunidades e oportunidades.",
  "Recursos Premium serão adicionais — não versões mutiladas do que já existe.",
];

export default function PremiumPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="Assinatura"
        title="NEXA Premium"
        description="Recursos adicionais e limites ampliados. Ainda sem preços definidos."
        actions={<Badge variant="neutral">Fase 6</Badge>}
      />

      <div className="space-y-5">
        <Alert variant="warning" title="Modelo comercial em definição">
          Nenhum preço foi validado e não há cobrança nesta versão. A área existe para registrar o
          desenho do modelo freemium e seus limites — não para simular uma assinatura.
        </Alert>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <div>
              <CardTitle>O que está sendo considerado</CardTitle>
              <CardDescription>Sem promessa de entrega antes da validação.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-[13px] leading-relaxed text-ink-soft">
              <li>Limites ampliados de uso da NEXA AI e de geração de currículos.</li>
              <li>Ferramentas avançadas de portfólio e análise de competências.</li>
              <li>Recursos para professores e instituições parceiras.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-surface-muted text-ink-soft">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <div>
              <CardTitle>Compromissos do modelo</CardTitle>
              <CardDescription>Regras que não serão negociadas.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-[13px] leading-relaxed text-ink-soft">
              {principles.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-line-strong" />
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="flex items-center gap-2 rounded-card border border-line bg-surface-muted/50 p-4 text-[12px] leading-relaxed text-ink-soft">
          <Coins className="size-4 shrink-0 text-warning" aria-hidden />
          Quando houver preço aprovado, a assinatura será processada por um provedor de pagamentos
          com cobrança somente para maiores de 18 anos ou com autorização do responsável.
        </div>
      </div>
    </div>
  );
}
