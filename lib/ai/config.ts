/**
 * NEXA AI configuration. Everything comes from the server environment; the
 * browser never receives the key. With any of the three required variables
 * missing, the feature is transparently disabled instead of faking answers.
 */

export type AiConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  /** Daily cap for free-tier accounts. */
  dailyLimit: number;
  /** Daily cap for Premium accounts (configurable, higher by default). */
  premiumDailyLimit: number;
  maxOutputTokens: number;
};

function boundedInt(name: string, fallback: number, min: number, max: number): number {
  const raw = Number(process.env[name]);
  if (!Number.isFinite(raw) || !Number.isInteger(raw)) return fallback;
  return Math.min(max, Math.max(min, raw));
}

export function getAiConfig(): AiConfig | null {
  const apiKey = process.env.AI_API_KEY?.trim();
  const baseUrl = process.env.AI_BASE_URL?.trim();
  const model = process.env.AI_MODEL?.trim();
  if (!apiKey || !baseUrl || !model) return null;

  return {
    apiKey,
    baseUrl,
    model,
    dailyLimit: boundedInt("AI_DAILY_MESSAGE_LIMIT", 20, 1, 500),
    premiumDailyLimit: boundedInt("AI_PREMIUM_DAILY_MESSAGE_LIMIT", 200, 1, 5000),
    maxOutputTokens: boundedInt("AI_MAX_OUTPUT_TOKENS", 800, 100, 4000),
  };
}

export function isAiConfigured(): boolean {
  return getAiConfig() !== null;
}

/** Start of the current day in UTC — the same boundary used for usage counts. */
export function startOfUtcDay(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
