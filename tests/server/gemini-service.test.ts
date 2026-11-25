import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { generateText, generateStructured } from '../../server/services/gemini.js';
import { EducationalExplanationSchema, geminiExplanationSchema } from '../../server/schemas/ai.js';
import { AiServiceError } from '../../server/services/ai-errors.js';

describe('Gemini AI Service — Mocked Execution & Control Logic', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.GEMINI_API_KEY = 'test_api_key_valid';
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('fails fast when API key is missing', async () => {
    delete process.env.GEMINI_API_KEY;

    await expect(generateText('test prompt')).rejects.toThrowError(AiServiceError);
    await expect(generateText('test prompt')).rejects.toMatchObject({
      code: 'AI_AUTH_ERROR',
      statusCode: 401,
      isRetryable: false
    });
  });

  it('successfully generates text using mocked client', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: 'This is a successful response from Gemini.'
        })
      }
    };

    const result = await generateText('Hello world', { clientOverride: mockClient });
    expect(result.text).toBe('This is a successful response from Gemini.');
    expect(result.attempts).toBe(1);
    expect(result.model).toBe('gemini-3.8-flash');
    expect(mockClient.models.generateContent).toHaveBeenCalledTimes(1);
  });

  it('successfully validates structured JSON response matching Zod schema', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            summary: 'Variable x is assigned the number 10.',
            concepts: ['Variable Assignment', 'Number Primitive'],
            importantNote: 'Primitive numbers are copied by value.'
          })
        })
      }
    };

    const result = await generateStructured(
      'Explain var x = 10;',
      EducationalExplanationSchema,
      geminiExplanationSchema,
      { clientOverride: mockClient }
    );

    expect(result.data.summary).toBe('Variable x is assigned the number 10.');
    expect(result.data.concepts).toHaveLength(2);
    expect(result.data.importantNote).toContain('Primitive');
    expect(result.attempts).toBe(1);
  });

  it('rejects malformed unparseable JSON with AI_INVALID_SCHEMA', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: 'This is not JSON at all { corrupt'
        })
      }
    };

    await expect(
      generateStructured(
        'Explain code',
        EducationalExplanationSchema,
        geminiExplanationSchema,
        { clientOverride: mockClient }
      )
    ).rejects.toMatchObject({
      code: 'AI_INVALID_SCHEMA',
      statusCode: 502,
      isRetryable: false
    });
  });

  it('rejects JSON missing required fields with AI_INVALID_SCHEMA', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            summary: 'Only summary is provided',
            // Missing 'concepts' and 'importantNote'
          })
        })
      }
    };

    await expect(
      generateStructured(
        'Explain code',
        EducationalExplanationSchema,
        geminiExplanationSchema,
        { clientOverride: mockClient }
      )
    ).rejects.toMatchObject({
      code: 'AI_INVALID_SCHEMA',
      statusCode: 502,
      isRetryable: false
    });
  });

  it('fast-fails non-retryable 401 error on attempt 1 without retry loops', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockRejectedValue({
          status: 401,
          message: 'API key not valid'
        })
      }
    };

    await expect(
      generateText('test', { clientOverride: mockClient })
    ).rejects.toMatchObject({
      code: 'AI_AUTH_ERROR',
      statusCode: 401,
      isRetryable: false
    });

    // Must be called exactly ONCE; no retries for 401
    expect(mockClient.models.generateContent).toHaveBeenCalledTimes(1);
  });

  it('fast-fails non-retryable 404 model error on attempt 1 without retry loops', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockRejectedValue({
          status: 404,
          message: 'Model not found'
        })
      }
    };

    await expect(
      generateText('test', { clientOverride: mockClient })
    ).rejects.toMatchObject({
      code: 'AI_INVALID_MODEL',
      statusCode: 404,
      isRetryable: false
    });

    expect(mockClient.models.generateContent).toHaveBeenCalledTimes(1);
  });

  it('retries transient 429 error and succeeds on subsequent attempt', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn()
          .mockRejectedValueOnce({ status: 429, message: 'Resource exhausted' })
          .mockResolvedValueOnce({ text: 'Success after retry' })
      }
    };

    const result = await generateText('test', { clientOverride: mockClient });
    expect(result.text).toBe('Success after retry');
    expect(result.attempts).toBe(2);
    expect(mockClient.models.generateContent).toHaveBeenCalledTimes(2);
  });

  it('halts retries immediately when remaining deadline budget is exhausted', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockRejectedValue({ status: 429, message: 'Quota exceeded' })
      }
    };

    // Set a tight 2000ms deadline budget (< minRetryBudgetMs of 2500ms)
    await expect(
      generateText('test', { clientOverride: mockClient, timeoutMs: 2000 })
    ).rejects.toMatchObject({
      code: 'AI_QUOTA_EXCEEDED',
      statusCode: 429
    });

    // Should halt after 1 attempt because remaining budget is insufficient for backoff retry
    expect(mockClient.models.generateContent).toHaveBeenCalledTimes(1);
  });

  it('preserves AI_UPSTREAM_UNAVAILABLE (HTTP 503) when retries halt due to deadline exhaustion', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockRejectedValue({
          status: 503,
          message: 'This model is currently experiencing high demand. Spikes in demand are usually temporary.'
        })
      }
    };

    // Set tight 2000ms deadline budget (< minRetryBudgetMs of 2500ms)
    await expect(
      generateText('test', { clientOverride: mockClient, timeoutMs: 2000 })
    ).rejects.toMatchObject({
      code: 'AI_UPSTREAM_UNAVAILABLE',
      statusCode: 503
    });

    expect(mockClient.models.generateContent).toHaveBeenCalledTimes(1);
  });

  it('preserves AI_UPSTREAM_UNAVAILABLE when retry attempt times out instead of masking as generic timeout', async () => {
    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';

    const mockClient = {
      models: {
        generateContent: vi.fn()
          .mockRejectedValueOnce({
            status: 503,
            message: 'This model is currently experiencing high demand.'
          })
          .mockRejectedValueOnce(abortErr)
      }
    };

    // With a 9000ms deadline budget, attempt 1 gets 503, then attempt 2 aborts/times out
    await expect(
      generateText('test', { clientOverride: mockClient, timeoutMs: 9000 })
    ).rejects.toMatchObject({
      code: 'AI_UPSTREAM_UNAVAILABLE',
      statusCode: 503
    });

    expect(mockClient.models.generateContent).toHaveBeenCalledTimes(2);
  });
});
