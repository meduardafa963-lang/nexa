import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

import { getAiConfig, parseAiModels } from "../../lib/ai/config";

/**
 * Configuration contract for NEXA AI, checked at startup/deploy time.
 *
 * These tests run without a database or browser: they ensure the app disables
 * the feature cleanly when the provider is incomplete, parses the fallback model
 * list, and bounds the usage limits exactly as the chat route expects.
 */

const ENV_KEYS = [
  "AI_API_KEY",
  "AI_BASE_URL",
  "AI_MODEL",
  "AI_DAILY_MESSAGE_LIMIT",
  "AI_PREMIUM_DAILY_MESSAGE_LIMIT",
  "AI_MAX_OUTPUT_TOKENS",
] as const;

let saved: Record<string, string | undefined> = {};

beforeEach(() => {
  saved = {};
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = saved[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("getAiConfig", () => {
  it("disables the feature when any required variable is missing or blank", () => {
    assert.equal(getAiConfig(), null);

    process.env.AI_API_KEY = "test-key";
    process.env.AI_BASE_URL = "https://provider.example/v1";
    assert.equal(getAiConfig(), null, "no AI_MODEL means disabled");

    process.env.AI_MODEL = "   ";
    assert.equal(getAiConfig(), null, "blank AI_MODEL means disabled");

    process.env.AI_MODEL = "model-a";
    delete process.env.AI_API_KEY;
    assert.equal(getAiConfig(), null, "no AI_API_KEY means disabled");
  });

  it("uses the first model as primary and keeps the fallback order", () => {
    process.env.AI_API_KEY = "test-key";
    process.env.AI_BASE_URL = "https://provider.example/v1";
    process.env.AI_MODEL = "gemini-3.5-flash-lite, gemini-3.1-flash-lite";

    const config = getAiConfig();
    assert.ok(config);
    assert.equal(config.model, "gemini-3.5-flash-lite");
    assert.deepEqual(config.models, ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]);
  });

  it("applies conservative defaults for the usage limits", () => {
    process.env.AI_API_KEY = "test-key";
    process.env.AI_BASE_URL = "https://provider.example/v1";
    process.env.AI_MODEL = "model-a";

    const config = getAiConfig();
    assert.ok(config);
    assert.equal(config.dailyLimit, 20);
    assert.equal(config.premiumDailyLimit, 200);
    assert.equal(config.maxOutputTokens, 800);
  });

  it("clamps out-of-range limits and ignores non-integers", () => {
    process.env.AI_API_KEY = "test-key";
    process.env.AI_BASE_URL = "https://provider.example/v1";
    process.env.AI_MODEL = "model-a";
    process.env.AI_DAILY_MESSAGE_LIMIT = "0";
    process.env.AI_PREMIUM_DAILY_MESSAGE_LIMIT = "99999";
    process.env.AI_MAX_OUTPUT_TOKENS = "not-a-number";

    const config = getAiConfig();
    assert.ok(config);
    assert.equal(config.dailyLimit, 1);
    assert.equal(config.premiumDailyLimit, 5000);
    assert.equal(config.maxOutputTokens, 800);
  });
});

describe("parseAiModels", () => {
  it("trims, removes blanks, de-duplicates and caps the list", () => {
    assert.deepEqual(parseAiModels(undefined), []);
    assert.deepEqual(parseAiModels(""), []);
    assert.deepEqual(parseAiModels(" a, b ,a,, c "), ["a", "b", "c"]);
    assert.deepEqual(parseAiModels("m1,m2,m3,m4,m5,m6"), ["m1", "m2", "m3", "m4", "m5"]);
  });
});
