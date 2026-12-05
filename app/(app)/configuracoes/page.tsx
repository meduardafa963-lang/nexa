import { BellRing, KeyRound, Palette, ShieldCheck, UserCog } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { AccountForm } from "@/components/settings/account-form";
import { NotificationForm } from "@/components/settings/notification-form";
import { MfaPanel } from "@/components/settings/mfa-panel";
import { PasswordForm } from "@/components/settings/password-form";
import { PrivacyForm } from "@/components/settings/privacy-form";
import { ThemeSelector } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ACCOUNT_TYPE_LABELS,
  type AccountType,
} from "@/lib/constants/domain";
import { isMfaRequired } from "@/lib/auth/mfa";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { toProfileData } from "@/lib/profile";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [profile, activeSessions, notifications, mfa] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    prisma.session.count({
      where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
    }),
    prisma.notificationPreference.findUnique({ where: { userId: user.id } }),
    prisma.userMfa.findUnique({
      where: { userId: user.id },
      select: { enabledAt: true },
    }),
  ]);
  const data = toProfileData(profile);
  const roleLabel = ACCOUNT_TYPE_LABELS[user.accountType as AccountType] ?? "Conta NEXA";

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="Configurações"
        title="Sua conta e preferências"
        description="Aparência, dados da conta, segurança e privacidade."
      />

      <div className="space-y-5">
        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <Palette className="size-4 text-primary" aria-hidden />
            <div>
              <CardTitle>Aparência</CardTitle>
              <CardDescription>A preferência fica salva neste navegador.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ThemeSelector />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <UserCog className="size-4 text-primary" aria-hidden />
            <div>
              <CardTitle>Dados da conta</CardTitle>
              <CardDescription>Informações de identificação e acesso.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <AccountForm displayName={user.displayName} />

            <dl className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
              <div>
                <dt className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                  E-mail
                </dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-ink">
                  {user.email}
                  <Badge variant="neutral">somente você</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                  Tipo de conta
                </dt>
                <dd className="mt-1 text-[13px] text-ink">{roleLabel}</dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                  Conta criada em
                </dt>
                <dd className="mt-1 text-[13px] text-ink">{formatDate(user.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                  Sessões ativas
                </dt>
                <dd className="mt-1 text-[13px] text-ink">
                  {activeSessions} {activeSessions === 1 ? "dispositivo" : "dispositivos"}
                </dd>
              </div>
            </dl>

            <p className="text-[11.5px] leading-relaxed text-ink-faint">
              Alterações de e-mail e de tipo de conta exigirão confirmação e revisão. A data de
              nascimento não é editável por aqui.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <KeyRound className="size-4 text-primary" aria-hidden />
            <div>
              <CardTitle>Segurança</CardTitle>
              <CardDescription>Senha, segundo fator e sessões.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <PasswordForm />
            <div className="border-t border-line pt-5">
              <MfaPanel
                enrolled={Boolean(mfa)}
                required={isMfaRequired(user)}
                enabledAt={mfa?.enabledAt ?? null}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <ShieldCheck className="size-4 text-primary" aria-hidden />
            <div>
              <CardTitle>Privacidade</CardTitle>
              <CardDescription>
                Controle quem pode ver cada parte do seu perfil.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <PrivacyForm privacy={data.privacy} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <BellRing className="size-4 text-primary" aria-hidden />
            <div>
              <CardTitle>Notificações</CardTitle>
              <CardDescription>Escolha quais interações geram avisos.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <NotificationForm
              preferences={{
                likes: notifications?.likes ?? true,
                comments: notifications?.comments ?? true,
                follows: notifications?.follows ?? true,
                communities: notifications?.communities ?? true,
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dados pessoais (LGPD)</CardTitle>
            <CardDescription>Seus direitos sobre os dados tratados pela plataforma.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-[13px] leading-relaxed text-ink-soft">
            <p>
              Exportação de dados, portabilidade e exclusão de conta ainda não estão implementadas.
              Elas entram na Fase 6, junto com os canais formais de atendimento e o encarregado de
              dados. Até lá, não há como excluir a conta por conta própria — essa limitação está
              registrada em <span className="text-ink">docs/ROADMAP.md</span>.
            </p>
            <p className="text-[11.5px] text-ink-faint">
              Nenhum dado pessoal é vendido. Registros de auditoria de segurança são mantidos para
              proteção da própria plataforma e das pessoas usuárias.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
