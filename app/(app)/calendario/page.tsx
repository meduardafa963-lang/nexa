import type { CalendarEvent } from "@prisma/client";
import { CalendarDays, Trash2 } from "lucide-react";
import type { Metadata } from "next";

import { deleteCalendarEventAction } from "@/app/actions/calendar";
import { PageHeader } from "@/components/app/page-header";
import { CalendarEventForm } from "@/components/calendar/calendar-event-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { CALENDAR_KIND_LABELS, type CalendarKind } from "@/lib/constants/calendar";
import { prisma } from "@/lib/db";
import { formatDateTime, formatMonth } from "@/lib/utils";

export const metadata: Metadata = { title: "Calendário" };

const dayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", timeZone: "UTC" });
const shortMonthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

export default async function CalendarPage() {
  const user = await requireUser();

  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  const events = await prisma.calendarEvent.findMany({
    where: { userId: user.id, startsAt: { gte: startOfToday } },
    orderBy: { startsAt: "asc" },
    take: 100,
  });

  const groups = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const key = formatMonth(event.startsAt);
    const group = groups.get(key);
    if (group) group.push(event);
    else groups.set(key, [event]);
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="Agenda"
        title="Calendário"
        description="Seus prazos e eventos em um só lugar. Itens criados aqui são privados e visíveis apenas para você."
        actions={
          <Badge variant={events.length > 0 ? "brand" : "neutral"}>
            {events.length} próximo(s)
          </Badge>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {groups.size === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Nenhum prazo ou evento"
              description="Adicione uma entrega, uma prova ou um encontro para acompanhar o que vem pela frente. Nada é sincronizado com calendários externos."
            />
          ) : (
            Array.from(groups.entries()).map(([month, items]) => (
              <section key={month}>
                <h2 className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-ink-faint uppercase first-letter:uppercase">
                  {month}
                </h2>
                <Card>
                  <CardContent className="py-0">
                    <ul className="divide-y divide-line">
                      {items.map((event) => (
                        <li key={event.id} className="flex items-start gap-3 py-3.5">
                          <div className="w-12 shrink-0 rounded-[0.625rem] border border-line bg-surface-muted/60 px-2 py-1.5 text-center">
                            <p className="text-[15px] leading-none font-semibold text-ink">
                              {dayFormatter.format(event.startsAt)}
                            </p>
                            <p className="mt-1 text-[10px] tracking-[0.08em] text-ink-faint uppercase">
                              {shortMonthFormatter.format(event.startsAt).replace(".", "")}
                            </p>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[13.5px] font-medium text-ink">{event.title}</p>
                              <Badge variant={event.kind === "DEADLINE" ? "warning" : "brand"}>
                                {CALENDAR_KIND_LABELS[event.kind as CalendarKind] ?? event.kind}
                              </Badge>
                            </div>
                            <p className="mt-0.5 text-[12px] text-ink-faint">
                              {formatDateTime(event.startsAt)}
                            </p>
                            {event.notes ? (
                              <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-ink-soft">
                                {event.notes}
                              </p>
                            ) : null}
                          </div>

                          <form action={deleteCalendarEventAction}>
                            <input type="hidden" name="eventId" value={event.id} />
                            <Button
                              type="submit"
                              size="sm"
                              variant="ghost"
                              aria-label={`Remover ${event.title}`}
                            >
                              <Trash2 className="size-4" aria-hidden />
                            </Button>
                          </form>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </section>
            ))
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <CalendarEventForm />

          <Card>
            <CardHeader>
              <CardTitle>Como funciona</CardTitle>
              <CardDescription>Sem simulação de integrações.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-[12px] leading-relaxed text-ink-soft">
              <p>
                Prazos e eventos são registros seus, guardados no banco da NEXA. Ninguém mais vê a
                sua agenda.
              </p>
              <p className="text-ink-faint">
                Sincronização com Google Agenda, prazos de oportunidades e eventos de comunidades
                entram nas próximas fases.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
