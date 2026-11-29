import { describe, it, expect } from 'vitest';
import { AiServiceError, classifyProviderError } from '../../server/services/ai-errors.js';

describe('AI Error Classification Module', () => {
  it('classifies 401 and invalid API key errors as non-retryable AI_AUTH_ERROR', () => {
    const err = classifyProviderError({ status: 401, message: 'API key not valid' });
    expect(err.code).toBe('AI_AUTH_ERROR');
    expect(err.statusCode).toBe(401);
    expect(err.isRetryable).toBe(false);
  });

  it('classifies 403 errors as non-retryable AI_PERMISSION_ERROR', () => {
    const err = classifyProviderError({ status: 403, message: 'Permission denied on resource' });
    expect(err.code).toBe('AI_PERMISSION_ERROR');
    expect(err.statusCode).toBe(403);
    expect(err.isRetryable).toBe(false);
  });

  it('classifies 404 model errors as non-retryable AI_INVALID_MODEL', () => {
    const err = classifyProviderError({ status: 404, message: 'models/unknown-model is not found' });
    expect(err.code).toBe('AI_INVALID_MODEL');
    expect(err.statusCode).toBe(404);
    expect(err.isRetryable).toBe(false);
  });

  it('classifies temporary 429 rate limit errors as retryable AI_RATE_LIMITED', () => {
    const err = classifyProviderError({ status: 429, message: 'Resource has been exhausted (rate limit exceeded)' });
    expect(err.code).toBe('AI_RATE_LIMITED');
    expect(err.statusCode).toBe(429);
    expect(err.isRetryable).toBe(true);
  });

  it('classifies daily/plan quota exhaustion as non-retryable AI_QUOTA_EXCEEDED', () => {
    const err = classifyProviderError({
      status: 429,
      message: 'You exceeded your current quota, please check your plan and billing details. Daily limit exceeded.'
    });
    expect(err.code).toBe('AI_QUOTA_EXCEEDED');
    expect(err.statusCode).toBe(429);
    expect(err.isRetryable).toBe(false);
  });

  it('classifies stringified JSON Google GenAI ApiError with QuotaFailure details as non-retryable AI_QUOTA_EXCEEDED', () => {
    const apiErrorPayload = JSON.stringify({
      error: {
        code: 429,
        message: 'Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 20, model: gemini-3.8-flash, description: Generate content requests per day limit exceeded on Free Tier.',
        status: 'RESOURCE_EXHAUSTED',
        details: [
          {
            '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
            violations: [
              {
                description: 'Generate content requests per day limit exceeded on Free Tier.',
                quotaMetric: 'generativelanguage.googleapis.com/generate_content_free_tier_requests',
                quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier'
              }
            ]
          }
        ]
      }
    });

    const err = classifyProviderError({ status: 429, message: apiErrorPayload });
    expect(err.code).toBe('AI_QUOTA_EXCEEDED');
    expect(err.statusCode).toBe(429);
    expect(err.isRetryable).toBe(false);
    expect(err.userMessage).toContain('daily request quota exceeded');
  });

  it('classifies 503 service unavailable as retryable AI_UPSTREAM_UNAVAILABLE', () => {
    const err = classifyProviderError({ status: 503, message: 'The model is overloaded' });
    expect(err.code).toBe('AI_UPSTREAM_UNAVAILABLE');
    expect(err.statusCode).toBe(503);
    expect(err.isRetryable).toBe(true);
  });

  it('classifies Google high demand messages as AI_UPSTREAM_UNAVAILABLE (HTTP 503)', () => {
    const err = classifyProviderError({
      message: 'This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.'
    });
    expect(err.code).toBe('AI_UPSTREAM_UNAVAILABLE');
    expect(err.statusCode).toBe(503);
    expect(err.isRetryable).toBe(true);
  });

  it('classifies nested SDK error objects with UNAVAILABLE status as AI_UPSTREAM_UNAVAILABLE', () => {
    const err = classifyProviderError({
      error: {
        code: 503,
        status: 'UNAVAILABLE',
        message: 'Service is temporarily unavailable.'
      }
    });
    expect(err.code).toBe('AI_UPSTREAM_UNAVAILABLE');
    expect(err.statusCode).toBe(503);
    expect(err.isRetryable).toBe(true);
  });

  it('classifies AbortError as non-retryable AI_TIMEOUT with HTTP 504', () => {
    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';

    const err = classifyProviderError(abortErr);
    expect(err.code).toBe('AI_TIMEOUT');
    expect(err.statusCode).toBe(504);
    expect(err.isRetryable).toBe(false);
  });

  it('serializes client response without exposing internalDetails or stack traces', () => {
    const err = new AiServiceError({
      code: 'AI_INTERNAL_ERROR',
      statusCode: 500,
      userMessage: 'An internal error occurred while communicating with the AI service.',
      isRetryable: false,
      internalDetails: 'Database connection failed at postgres://user:secret@host'
    });

    const clientPayload = err.toClientResponse('req-test-123');
    expect(clientPayload.success).toBe(false);
    expect(clientPayload.error.code).toBe('AI_INTERNAL_ERROR');
    expect(clientPayload.error.requestId).toBe('req-test-123');
    expect(JSON.stringify(clientPayload)).not.toContain('postgres://');
    expect(JSON.stringify(clientPayload)).not.toContain('internalDetails');
  });

  it('correctly classifies 429 with per-minute quota metric as retryable AI_RATE_LIMITED instead of daily AI_QUOTA_EXCEEDED', () => {
    const rateLimitPayload = JSON.stringify({
      error: {
        code: 429,
        message: "Quota exceeded for quota metric 'generativelanguage.googleapis.com/generate_content_requests' and limit 'GenerateRequestsPerMinutePerProjectPerModel' of quota group 'default' to model 'gemini-3.8-flash'.",
        status: 'RESOURCE_EXHAUSTED',
        details: [
          {
            '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
            violations: [
              {
                description: 'Generate content requests per minute limit exceeded on Free Tier.',
                quotaMetric: 'generativelanguage.googleapis.com/generate_content_requests',
                quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier'
              }
            ]
          }
        ]
      }
    });

    const err = classifyProviderError({ status: 429, message: rateLimitPayload });
    expect(err.code).toBe('AI_RATE_LIMITED');
    expect(err.statusCode).toBe(429);
    expect(err.isRetryable).toBe(true);
    expect(err.userMessage).toContain('rate limit reached');
  });

  it('extracts provider-supplied RetryInfo delay into AI_RATE_LIMITED user message', () => {
    const retryInfoPayload = JSON.stringify({
      error: {
        code: 429,
        message: 'Resource has been exhausted (e.g. check quota).',
        status: 'RESOURCE_EXHAUSTED',
        details: [
          {
            '@type': 'type.googleapis.com/google.rpc.RetryInfo',
            retryDelay: '15s'
          }
        ]
      }
    });

    const err = classifyProviderError({ status: 429, message: retryInfoPayload });
    expect(err.code).toBe('AI_RATE_LIMITED');
    expect(err.statusCode).toBe(429);
    expect(err.isRetryable).toBe(true);
    expect(err.userMessage).toContain('15s');
  });

  it('classifies HTTP 504 and Gateway Timeout as non-retryable AI_TIMEOUT', () => {
    const err = classifyProviderError({ status: 504, message: 'Gateway Timeout' });
    expect(err.code).toBe('AI_TIMEOUT');
    expect(err.statusCode).toBe(504);
    expect(err.isRetryable).toBe(false);
  });

  it('classifies 504 with unavailable in message as AI_TIMEOUT rather than AI_UPSTREAM_UNAVAILABLE', () => {
    const err = classifyProviderError({
      status: 504,
      message: 'The upstream server is temporarily unavailable or timed out.'
    });
    expect(err.code).toBe('AI_TIMEOUT');
    expect(err.statusCode).toBe(504);
    expect(err.isRetryable).toBe(false);
  });

  it('classifies DEADLINE_EXCEEDED status in error objects as AI_TIMEOUT', () => {
    const err = classifyProviderError({
      error: {
        code: 504,
        status: 'DEADLINE_EXCEEDED',
        message: 'Deadline exceeded while waiting for model response.'
      }
    });
    expect(err.code).toBe('AI_TIMEOUT');
    expect(err.statusCode).toBe(504);
    expect(err.isRetryable).toBe(false);
  });

  it('classifies Google SDK APIUserAbortError and APIConnectionTimeoutError as AI_TIMEOUT', () => {
    const userAbort = new Error('The user aborted a request.');
    userAbort.name = 'APIUserAbortError';
    const err1 = classifyProviderError(userAbort);
    expect(err1.code).toBe('AI_TIMEOUT');
    expect(err1.statusCode).toBe(504);

    const connTimeout = new Error('Request timed out.');
    connTimeout.name = 'APIConnectionTimeoutError';
    const err2 = classifyProviderError(connTimeout);
    expect(err2.code).toBe('AI_TIMEOUT');
    expect(err2.statusCode).toBe(504);
  });

  it('never labels a 502 Bad Gateway as a confirmed Google 503', () => {
    const err = classifyProviderError({ status: 502, message: 'Bad Gateway from edge' });
    expect(err.code).toBe('AI_BAD_GATEWAY');
    expect(err.statusCode).toBe(502);
    expect(err.code).not.toBe('AI_UPSTREAM_UNAVAILABLE');
  });

  it('never labels generic network errors as confirmed Google 503', () => {
    const err = classifyProviderError(new Error('fetch failed: connect ECONNREFUSED 127.0.0.1:443'));
    expect(err.code).toBe('AI_NETWORK_ERROR');
    expect(err.code).not.toBe('AI_UPSTREAM_UNAVAILABLE');
  });
});
