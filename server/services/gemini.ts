/**
 * CodeFlow — Gemini AI Service Layer
 * 
 * Implements deadline-governed upstream execution, bounded exponential
 * retries for transient failures, Zod structured output validation,
 * and privacy-preserving audit telemetry.
 */

import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { getAiConfig, isApiKeyConfigured } from '../config/ai.js';
import { AiServiceError, classifyProviderError } from './ai-errors.js';

export interface TextGenerationResult {
  text: string;
  durationMs: number;
  model: string;
  requestId: string;
  attempts: number;
}

export interface StructuredGenerationResult<T> {
  data: T;
  rawText: string;
  durationMs: number;
  model: string;
  requestId: string;
  attempts: number;
}

export interface GenerationOptions {
  requestId?: string;
  timeoutMs?: number;
  clientOverride?: any; // For unit testing mocks
}

/**
 * Sanitized Audit Logger
 * Logs request telemetry without sensitive payload or API key leakage.
 */
function logTelemetry(data: {
  requestId: string;
  provider: 'google';
  model: string;
  durationMs: number;
  attempt: number;
  status: 'SUCCESS' | 'ERROR';
  errorCategory?: string;
}) {
  const logLine = JSON.stringify({
    timestamp: new Date().toISOString(),
    ...data
  });
  if (data.status === 'ERROR') {
    console.error(`[AI-TELEMETRY] ${logLine}`);
  } else {
    console.log(`[AI-TELEMETRY] ${logLine}`);
  }
}

/**
 * Creates or retrieves the GoogleGenAI SDK client.
 */
function createGenAiClient(apiKey: string, clientOverride?: any): any {
  if (clientOverride) {
    return clientOverride;
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Generates plain text using the configured Gemini model under the deadline budget.
 */
export async function generateText(
  prompt: string,
  options: GenerationOptions = {}
): Promise<TextGenerationResult> {
  const config = getAiConfig();
  const requestId = options.requestId || `req-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const startTime = Date.now();

  if (!isApiKeyConfigured() && !options.clientOverride) {
    throw new AiServiceError({
      code: 'AI_AUTH_ERROR',
      statusCode: 401,
      userMessage: 'GEMINI_API_KEY is not configured on the server. Please add your key to .env.local.',
      isRetryable: false,
      internalDetails: 'Missing or empty GEMINI_API_KEY'
    });
  }

  const overallDeadlineMs = options.timeoutMs || config.deadlineMs;
  let attempt = 0;
  let lastError: AiServiceError | null = null;
  const client = createGenAiClient(config.apiKey, options.clientOverride);

  while (attempt < config.maxAttempts) {
    attempt++;
    const attemptStartTime = Date.now();
    const elapsed = Date.now() - startTime;
    const remainingBudget = overallDeadlineMs - elapsed;

    // Guard: Insufficient time remaining for a viable attempt
    if (remainingBudget < config.minRetryBudgetMs && attempt > 1) {
      if (lastError) {
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs: elapsed,
          attempt: attempt - 1,
          status: 'ERROR',
          errorCategory: lastError.code
        });
        throw new AiServiceError({
          code: lastError.code,
          statusCode: lastError.statusCode,
          userMessage: lastError.userMessage,
          isRetryable: lastError.isRetryable,
          internalDetails: `${lastError.internalDetails || lastError.userMessage} (Server deadline budget exhausted after ${elapsed}ms; retries halted)`,
          cause: lastError
        });
      }

      logTelemetry({
        requestId,
        provider: 'google',
        model: config.model,
        durationMs: elapsed,
        attempt,
        status: 'ERROR',
        errorCategory: 'AI_TIMEOUT'
      });
      throw new AiServiceError({
        code: 'AI_TIMEOUT',
        statusCode: 504,
        userMessage: 'The AI request exceeded its total server-side execution deadline.',
        isRetryable: false,
        internalDetails: `Remaining budget exhausted (${remainingBudget}ms remaining)`
      });
    }

    const attemptTimeout = Math.min(
      config.singleAttemptMaxMs,
      Math.max(1000, remainingBudget - config.reserveBufferMs)
    );

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), attemptTimeout);

    try {
      const response = await client.models.generateContent({
        model: config.model,
        contents: prompt,
        config: {
          abortSignal: controller.signal
        }
      });

      clearTimeout(timeoutHandle);
      const text = response?.text;

      if (!text || typeof text !== 'string' || text.trim().length === 0) {
        throw new AiServiceError({
          code: 'AI_INVALID_RESPONSE',
          statusCode: 502,
          userMessage: 'The AI service returned an empty or invalid response.',
          isRetryable: false,
          internalDetails: 'Response candidates contained no extractable text'
        });
      }

      const durationMs = Date.now() - startTime;
      logTelemetry({
        requestId,
        provider: 'google',
        model: config.model,
        durationMs,
        attempt,
        status: 'SUCCESS'
      });

      return {
        text: text.trim(),
        durationMs,
        model: config.model,
        requestId,
        attempts: attempt
      };
    } catch (err: unknown) {
      clearTimeout(timeoutHandle);
      const classified = classifyProviderError(err);

      // If the current failure is a timeout/abort, but a previous attempt failed with an upstream provider error (e.g. 503 or 429),
      // preserve the original upstream failure as the root cause instead of masking it as a generic client timeout.
      if (classified.code === 'AI_TIMEOUT' && lastError) {
        const durationMs = Date.now() - startTime;
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs,
          attempt,
          status: 'ERROR',
          errorCategory: lastError.code
        });
        throw new AiServiceError({
          code: lastError.code,
          statusCode: lastError.statusCode,
          userMessage: lastError.userMessage,
          isRetryable: lastError.isRetryable,
          internalDetails: `${lastError.internalDetails || lastError.userMessage} (Retry attempt timed out; server deadline budget of ${overallDeadlineMs}ms exhausted after ${durationMs}ms)`,
          cause: lastError
        });
      }

      lastError = classified;

      // Fast-fail if not retryable or final attempt reached
      if (!classified.isRetryable || attempt >= config.maxAttempts) {
        const durationMs = Date.now() - startTime;
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs,
          attempt,
          status: 'ERROR',
          errorCategory: classified.code
        });
        throw classified;
      }

      // Avoid automatic retries that multiply long-running requests or consume quota:
      // If the individual attempt took > 3500ms, automatic immediate retries within the same
      // HTTP connection multiply queue latency and consume rate limit quota.
      const attemptDuration = Date.now() - attemptStartTime;
      if (attemptDuration > 3500) {
        const durationMs = Date.now() - startTime;
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs,
          attempt,
          status: 'ERROR',
          errorCategory: classified.code
        });
        throw classified;
      }

      // Calculate backoff delay with randomized jitter
      const backoffDelay = Math.min(800 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 300), 2000);
      const timeAfterBackoff = remainingBudget - backoffDelay;

      if (timeAfterBackoff < config.minRetryBudgetMs) {
        // Budget exhausted, stop retries immediately while preserving the upstream error
        const durationMs = Date.now() - startTime;
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs,
          attempt,
          status: 'ERROR',
          errorCategory: classified.code
        });
        throw new AiServiceError({
          code: classified.code,
          statusCode: classified.statusCode,
          userMessage: classified.userMessage,
          isRetryable: classified.isRetryable,
          internalDetails: `${classified.internalDetails || classified.userMessage} (Server deadline budget exhausted: ${timeAfterBackoff}ms remaining after backoff < ${config.minRetryBudgetMs}ms minimum retry budget)`,
          cause: classified
        });
      }

      // Wait for backoff before next attempt
      await new Promise(resolve => setTimeout(resolve, backoffDelay));
    }
  }

  if (lastError) {
    throw new AiServiceError({
      code: lastError.code,
      statusCode: lastError.statusCode,
      userMessage: lastError.userMessage,
      isRetryable: lastError.isRetryable,
      internalDetails: `${lastError.internalDetails || lastError.userMessage} (Server deadline budget of ${overallDeadlineMs}ms exhausted after ${config.maxAttempts} attempts)`,
      cause: lastError
    });
  }

  throw new AiServiceError({
    code: 'AI_TIMEOUT',
    statusCode: 504,
    userMessage: 'AI request timed out after maximum retry attempts.',
    isRetryable: false
  });
}

/**
 * Generates structured JSON conforming to a Zod schema using the configured Gemini model.
 */
export async function generateStructured<T>(
  prompt: string,
  schema: z.ZodType<T>,
  geminiSchema: unknown,
  options: GenerationOptions = {}
): Promise<StructuredGenerationResult<T>> {
  const config = getAiConfig();
  const requestId = options.requestId || `req-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const startTime = Date.now();

  if (!isApiKeyConfigured() && !options.clientOverride) {
    throw new AiServiceError({
      code: 'AI_AUTH_ERROR',
      statusCode: 401,
      userMessage: 'GEMINI_API_KEY is not configured on the server. Please add your key to .env.local.',
      isRetryable: false,
      internalDetails: 'Missing or empty GEMINI_API_KEY'
    });
  }

  const overallDeadlineMs = options.timeoutMs || config.deadlineMs;
  let attempt = 0;
  let lastError: AiServiceError | null = null;
  const client = createGenAiClient(config.apiKey, options.clientOverride);

  while (attempt < config.maxAttempts) {
    attempt++;
    const attemptStartTime = Date.now();
    const elapsed = Date.now() - startTime;
    const remainingBudget = overallDeadlineMs - elapsed;

    if (remainingBudget < config.minRetryBudgetMs && attempt > 1) {
      if (lastError) {
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs: elapsed,
          attempt: attempt - 1,
          status: 'ERROR',
          errorCategory: lastError.code
        });
        throw new AiServiceError({
          code: lastError.code,
          statusCode: lastError.statusCode,
          userMessage: lastError.userMessage,
          isRetryable: lastError.isRetryable,
          internalDetails: `${lastError.internalDetails || lastError.userMessage} (Server deadline budget exhausted after ${elapsed}ms; retries halted)`,
          cause: lastError
        });
      }

      logTelemetry({
        requestId,
        provider: 'google',
        model: config.model,
        durationMs: elapsed,
        attempt,
        status: 'ERROR',
        errorCategory: 'AI_TIMEOUT'
      });
      throw new AiServiceError({
        code: 'AI_TIMEOUT',
        statusCode: 504,
        userMessage: 'The AI request exceeded its total server-side execution deadline.',
        isRetryable: false,
        internalDetails: `Remaining budget exhausted (${remainingBudget}ms remaining)`
      });
    }

    const attemptTimeout = Math.min(
      config.singleAttemptMaxMs,
      Math.max(1000, remainingBudget - config.reserveBufferMs)
    );

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), attemptTimeout);

    try {
      const response = await client.models.generateContent({
        model: config.model,
        contents: prompt,
        config: {
          abortSignal: controller.signal,
          responseMimeType: 'application/json',
          responseSchema: geminiSchema as any
        }
      });

      clearTimeout(timeoutHandle);
      const text = response?.text;

      if (!text || typeof text !== 'string' || text.trim().length === 0) {
        throw new AiServiceError({
          code: 'AI_INVALID_RESPONSE',
          statusCode: 502,
          userMessage: 'The AI service returned an empty structured response.',
          isRetryable: false
        });
      }

      // Parse JSON payload
      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(text);
      } catch (parseErr) {
        throw new AiServiceError({
          code: 'AI_INVALID_SCHEMA',
          statusCode: 502,
          userMessage: 'The AI model generated unparseable JSON output.',
          isRetryable: false,
          internalDetails: `JSON parse error: ${(parseErr as Error).message}`
        });
      }

      // Validate against Zod schema
      const validationResult = schema.safeParse(parsedJson);
      if (!validationResult.success) {
        const errorIssues = validationResult.error.issues
          .map(i => `${i.path.join('.')}: ${i.message}`)
          .join('; ');
        throw new AiServiceError({
          code: 'AI_INVALID_SCHEMA',
          statusCode: 502,
          userMessage: 'The AI model response did not conform to the expected structured format.',
          isRetryable: false,
          internalDetails: `Zod validation failed: ${errorIssues}`
        });
      }

      const durationMs = Date.now() - startTime;
      logTelemetry({
        requestId,
        provider: 'google',
        model: config.model,
        durationMs,
        attempt,
        status: 'SUCCESS'
      });

      return {
        data: validationResult.data,
        rawText: text,
        durationMs,
        model: config.model,
        requestId,
        attempts: attempt
      };
    } catch (err: unknown) {
      clearTimeout(timeoutHandle);
      const classified = classifyProviderError(err);

      // If the current failure is a timeout/abort, but a previous attempt failed with an upstream provider error (e.g. 503 or 429),
      // preserve the original upstream failure as the root cause instead of masking it as a generic client timeout.
      if (classified.code === 'AI_TIMEOUT' && lastError) {
        const durationMs = Date.now() - startTime;
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs,
          attempt,
          status: 'ERROR',
          errorCategory: lastError.code
        });
        throw new AiServiceError({
          code: lastError.code,
          statusCode: lastError.statusCode,
          userMessage: lastError.userMessage,
          isRetryable: lastError.isRetryable,
          internalDetails: `${lastError.internalDetails || lastError.userMessage} (Retry attempt timed out; server deadline budget of ${overallDeadlineMs}ms exhausted after ${durationMs}ms)`,
          cause: lastError
        });
      }

      lastError = classified;

      if (!classified.isRetryable || attempt >= config.maxAttempts) {
        const durationMs = Date.now() - startTime;
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs,
          attempt,
          status: 'ERROR',
          errorCategory: classified.code
        });
        throw classified;
      }

      // Avoid automatic retries that multiply long-running requests or consume quota:
      // If the individual attempt took > 3500ms, automatic immediate retries within the same
      // HTTP connection multiply queue latency and consume rate limit quota.
      const attemptDuration = Date.now() - attemptStartTime;
      if (attemptDuration > 3500) {
        const durationMs = Date.now() - startTime;
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs,
          attempt,
          status: 'ERROR',
          errorCategory: classified.code
        });
        throw classified;
      }

      const backoffDelay = Math.min(800 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 300), 2000);
      const timeAfterBackoff = remainingBudget - backoffDelay;

      if (timeAfterBackoff < config.minRetryBudgetMs) {
        const durationMs = Date.now() - startTime;
        logTelemetry({
          requestId,
          provider: 'google',
          model: config.model,
          durationMs,
          attempt,
          status: 'ERROR',
          errorCategory: classified.code
        });
        throw new AiServiceError({
          code: classified.code,
          statusCode: classified.statusCode,
          userMessage: classified.userMessage,
          isRetryable: classified.isRetryable,
          internalDetails: `${classified.internalDetails || classified.userMessage} (Server deadline budget exhausted: ${timeAfterBackoff}ms remaining after backoff < ${config.minRetryBudgetMs}ms minimum retry budget)`,
          cause: classified
        });
      }

      await new Promise(resolve => setTimeout(resolve, backoffDelay));
    }
  }

  if (lastError) {
    throw new AiServiceError({
      code: lastError.code,
      statusCode: lastError.statusCode,
      userMessage: lastError.userMessage,
      isRetryable: lastError.isRetryable,
      internalDetails: `${lastError.internalDetails || lastError.userMessage} (Server deadline budget of ${overallDeadlineMs}ms exhausted after ${config.maxAttempts} attempts)`,
      cause: lastError
    });
  }

  throw new AiServiceError({
    code: 'AI_TIMEOUT',
    statusCode: 504,
    userMessage: 'AI request timed out after maximum retry attempts.',
    isRetryable: false
  });
}
