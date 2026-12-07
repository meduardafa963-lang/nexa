"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState, type ActionState } from "@/lib/actions/shared";
import { simulateCheckoutAction } from "@/app/actions/billing";

export function SimulatedCheckout({
  planKey,
  planName,
  priceLabel,
}: {
  planKey: string;
  planName: string;
  priceLabel: string;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    simulateCheckoutAction,
    emptyActionState,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pagamento simulado</CardTitle>
        <CardDescription>
          Ambiente de demonstração: nenhum valor é cobrado e nenhum dado de cartão é
          transmitido ou armazenado. Use dados fictícios.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="planKey" value={planKey} />

          <div className="rounded-card border border-warning/40 bg-warning-soft/40 p-3 text-[12.5px] text-ink-soft">
            <strong className="text-ink">Simulação</strong> — esta é uma plataforma de
            pagamento fictícia. Ativar a assinatura concede o plano {planName} ({priceLabel})
            à sua conta para fins de teste.
          </div>

          <Field label="Nome no cartão" htmlFor="cardName">
            <Input id="cardName" name="cardName" placeholder="Nome fictício" autoComplete="off" />
          </Field>
          <Field label="Número do cartão" htmlFor="cardNumber">
            <Input
              id="cardNumber"
              name="cardNumber"
              placeholder="4242 4242 4242 4242"
              inputMode="numeric"
              autoComplete="off"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Validade" htmlFor="cardExpiry">
              <Input id="cardExpiry" name="cardExpiry" placeholder="MM/AA" autoComplete="off" />
            </Field>
            <Field label="CVV" htmlFor="cardCvv">
              <Input id="cardCvv" name="cardCvv" placeholder="123" inputMode="numeric" autoComplete="off" />
            </Field>
          </div>

          {state.message ? (
            <p
              role="status"
              className={
                state.ok
                  ? "text-[12.5px] text-success"
                  : "text-[12.5px] text-danger"
              }
            >
              {state.message}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <SubmitButton>Confirmar pagamento simulado</SubmitButton>
            <Button type="button" variant="secondary" onClick={() => history.back()}>
              Voltar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
