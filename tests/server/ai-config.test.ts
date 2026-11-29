import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getAiConfig, isApiKeyConfigured, getSafeConfigSummary } from '../../server/config/ai.js';

describe('AI Configuration Module', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('provides safe fallback defaults when environment variables are unset', () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
    delete process.env.AI_REQUEST_DEADLINE_MS;

    const config = getAiConfig();
    expect(config.model).toBe('gemini-3.8-flash');
    expect(config.deadlineMs).toBe(9000);
    expect(config.maxAttempts).toBe(3);
    expect(config.singleAttemptMaxMs).toBe(5000);
    expect(config.minRetryBudgetMs).toBe(2500);
  });

  it('correctly reports unconfigured state when API key is missing or is placeholder', () => {
    delete process.env.GEMINI_API_KEY;
    expect(isApiKeyConfigured()).toBe(false);

    process.env.GEMINI_API_KEY = 'your_gemini_api_key_here';
    expect(isApiKeyConfigured()).toBe(false);

    process.env.GEMINI_API_KEY = 'short';
    expect(isApiKeyConfigured()).toBe(false);

    process.env.GEMINI_API_KEY = 'valid_test_key_12345678';
    expect(isApiKeyConfigured()).toBe(true);
  });

  it('returns safe summary that never exposes API key', () => {
    process.env.GEMINI_API_KEY = 'super_secret_key_never_leak_this';
    process.env.GEMINI_MODEL = 'custom-model-id';

    const summary = getSafeConfigSummary();
    expect(summary.isConfigured).toBe(true);
    expect(summary.model).toBe('custom-model-id');
    expect(summary).not.toHaveProperty('apiKey');
    expect(JSON.stringify(summary)).not.toContain('super_secret_key');
  });

  it('allows configurable deadline up to 120,000ms in local environment', () => {
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    process.env.AI_REQUEST_DEADLINE_MS = '60000';

    const config = getAiConfig();
    expect(config.deadlineMs).toBe(60000);
    expect(config.reserveBufferMs).toBe(1000);
  });

  it('clamps deadline to 14,000ms on Vercel to protect against 15s maxDuration timeouts', () => {
    process.env.VERCEL = '1';
    process.env.AI_REQUEST_DEADLINE_MS = '60000';

    const config = getAiConfig();
    expect(config.deadlineMs).toBe(14000);
    expect(config.singleAttemptMaxMs).toBe(13000);
    expect(config.reserveBufferMs).toBe(1000);
  });

  it('defaults to 14,000ms on Vercel when AI_REQUEST_DEADLINE_MS is unset', () => {
    process.env.VERCEL = '1';
    delete process.env.AI_REQUEST_DEADLINE_MS;

    const config = getAiConfig();
    expect(config.deadlineMs).toBe(14000);
    expect(config.singleAttemptMaxMs).toBe(13000);
    expect(config.reserveBufferMs).toBe(1000);
  });

  it('disables automatic generation retries in production (maxAttempts: 1)', () => {
    process.env.VERCEL = '1';
    delete process.env.AI_MAX_ATTEMPTS;

    const config = getAiConfig();
    expect(config.maxAttempts).toBe(1);
  });

  it('honors explicit AI_MAX_ATTEMPTS override when provided', () => {
    process.env.VERCEL = '1';
    process.env.AI_MAX_ATTEMPTS = '2';

    const config = getAiConfig();
    expect(config.maxAttempts).toBe(2);
  });
});
