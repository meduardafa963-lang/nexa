import { formatSecret, otpauthUri } from "@/lib/auth/totp";

/**
 * Enrollment instructions. There is no QR image: the key and the otpauth URI
 * are shown as text, which works with every authenticator app that accepts a
 * manual setup key and keeps the page dependency-free.
 */
export function MfaEnrollmentDetails({
  secret,
  email,
}: {
  secret: string;
  email: string;
}) {
  const uri = otpauthUri(secret, email);

  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-2 pl-5 text-[13px] leading-relaxed text-ink-soft">
        <li>Abra seu app autenticador (Google Authenticator, Microsoft Authenticator, Authy, 1Password…).</li>
        <li>Escolha adicionar uma conta e informe esta chave:</li>
      </ol>

      <div className="rounded-xl border border-line bg-surface-muted/70 p-4">
        <p className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
          Chave de configuração
        </p>
        <code
          data-testid="mfa-secret"
          className="mt-1 block font-mono text-[15px] tracking-[0.08em] break-all text-ink"
        >
          {formatSecret(secret)}
        </code>
        <p className="mt-2 text-[11.5px] leading-relaxed text-ink-faint">
          Conta: {email} · Emissor: NEXA · SHA1 · 6 dígitos · 30 segundos
        </p>
      </div>

      <details className="text-[12px] text-ink-soft">
        <summary className="cursor-pointer font-medium text-ink">Endereço otpauth (avançado)</summary>
        <code className="mt-2 block break-all rounded-lg bg-surface-muted/70 p-3 font-mono text-[11.5px] text-ink-soft">
          {uri}
        </code>
      </details>

      <p className="text-[11.5px] leading-relaxed text-ink-faint">
        Depois de adicionar a conta, informe abaixo o código de 6 dígitos que o app mostrar.
      </p>
    </div>
  );
}
