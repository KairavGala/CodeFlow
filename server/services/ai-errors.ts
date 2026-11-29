/**
 * CodeFlow — AI Error Taxonomy & Provider Error Classifier
 * 
 * Maps upstream Google GenAI and system errors into classified, secure,
 * user-safe errors with appropriate HTTP status codes and retry flags.
 */

export type AiErrorCode =
  | 'AI_AUTH_ERROR'
  | 'AI_PERMISSION_ERROR'
  | 'AI_INVALID_MODEL'
  | 'AI_QUOTA_EXCEEDED'
  | 'AI_RATE_LIMITED'
  | 'AI_TIMEOUT'
  | 'AI_UPSTREAM_UNAVAILABLE'
  | 'AI_INVALID_SCHEMA'
  | 'AI_INVALID_RESPONSE'
  | 'AI_CONFIGURATION_ERROR'
  | 'AI_BAD_GATEWAY'
  | 'AI_NETWORK_ERROR'
  | 'AI_INTERNAL_ERROR';

export interface AiServiceErrorParams {
  code: AiErrorCode;
  statusCode: number;
  userMessage: string;
  isRetryable: boolean;
  internalDetails?: string;
  cause?: unknown;
}

export class AiServiceError extends Error {
  public readonly code: AiErrorCode;
  public readonly statusCode: number;
  public readonly isRetryable: boolean;
  public readonly userMessage: string;
  public readonly internalDetails?: string;

  constructor(params: AiServiceErrorParams) {
    super(params.userMessage);
    this.name = 'AiServiceError';
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.isRetryable = params.isRetryable;
    this.userMessage = params.userMessage;
    this.internalDetails = params.internalDetails;
    if (params.cause) {
      this.cause = params.cause;
    }
  }

  /**
   * Serializes error into safe client payload without leaking credentials or stack traces.
   */
  toClientResponse(requestId?: string) {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.userMessage,
        retryable: this.isRetryable,
        requestId: requestId || 'req-unassigned'
      }
    };
  }
}

/**
 * Classifies an unknown upstream error (from @google/genai or fetch/abort)
 * into a typed AiServiceError.
 */
export function classifyProviderError(err: unknown): AiServiceError {
  if (err instanceof AiServiceError) {
    return err;
  }

  // Inspect error objects for HTTP status or message indicators
  const errObj = (err && typeof err === 'object') ? (err as Record<string, any>) : {};

  // Parse stringified JSON in message (standard in @google/genai ApiError)
  let parsedJsonError: Record<string, any> | null = null;
  if (typeof errObj.message === 'string' && errObj.message.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(errObj.message);
      if (parsed.error && typeof parsed.error === 'object') {
        parsedJsonError = parsed.error;
      }
    } catch {
      // not JSON
    }
  }

  const effectiveError = parsedJsonError || errObj.error || errObj;

  const status = Number(
    errObj.status ||
    errObj.statusCode ||
    errObj.httpStatus ||
    effectiveError.code ||
    errObj.response?.status ||
    0
  );
  const message = String(
    effectiveError.message ||
    errObj.message ||
    err ||
    ''
  ).toLowerCase();
  const errorStatus = String(effectiveError.status || errObj.error?.status || '').toUpperCase();
  const errorName = String(errObj.name || (err instanceof Error ? err.name : '') || '');

  // 1. Timeout / Abort / Deadline Exceeded (HTTP 504)
  // Must be evaluated first to ensure 504s and aborted requests are NEVER misclassified
  // as AI_UPSTREAM_UNAVAILABLE even if their message contains "unavailable" or "service unavailable".
  const isTimeout =
    errorName === 'AbortError' ||
    errorName === 'APIUserAbortError' ||
    errorName === 'APIConnectionTimeoutError' ||
    status === 504 ||
    errorStatus === 'DEADLINE_EXCEEDED' ||
    errorStatus === 'GATEWAY_TIMEOUT' ||
    message.includes('deadline_exceeded') ||
    message.includes('deadline exceeded') ||
    message.includes('gateway timeout') ||
    message.includes('timed out') ||
    message.includes('timeout') ||
    message.includes('abort');

  if (isTimeout) {
    return new AiServiceError({
      code: 'AI_TIMEOUT',
      statusCode: 504,
      userMessage: 'The AI request timed out. Please try again.',
      isRetryable: false,
      internalDetails: message || errorName || '504 Gateway Timeout / Deadline Exceeded',
      cause: err
    });
  }

  // 1. Authentication & Permission Errors (Non-retryable)
  if (status === 401 || message.includes('api_key_invalid') || message.includes('api key not valid')) {
    return new AiServiceError({
      code: 'AI_AUTH_ERROR',
      statusCode: 401,
      userMessage: 'Invalid Gemini API key. Please check your server environment configuration.',
      isRetryable: false,
      internalDetails: '401 Unauthorized / Invalid API Key',
      cause: err
    });
  }

  if (status === 403 || message.includes('permission_denied') || message.includes('forbidden')) {
    return new AiServiceError({
      code: 'AI_PERMISSION_ERROR',
      statusCode: 403,
      userMessage: 'Gemini API permission denied. Verify account access and API restrictions.',
      isRetryable: false,
      internalDetails: '403 Forbidden / Permission Denied',
      cause: err
    });
  }

  // 2. Model Not Found / Invalid Model Identifier (Non-retryable)
  if (status === 404 || (message.includes('model') && (message.includes('not found') || message.includes('unsupported') || message.includes('no longer available')))) {
    return new AiServiceError({
      code: 'AI_INVALID_MODEL',
      statusCode: 404,
      userMessage: 'The configured Gemini model identifier is not available or does not support this feature.',
      isRetryable: false,
      internalDetails: '404 Model Not Found',
      cause: err
    });
  }

  // 3. Quota Exceeded vs. Rate Limits (Distinguish daily/account quota from temporary rate limit)
  if (
    status === 429 ||
    errorStatus === 'RESOURCE_EXHAUSTED' ||
    message.includes('resource_exhausted') ||
    message.includes('rate limit') ||
    message.includes('rate_limit') ||
    message.includes('quota')
  ) {
    const details = Array.isArray(effectiveError.details) ? effectiveError.details : [];

    // Check for QuotaFailure details
    const quotaViolation = details.find((d: any) =>
      d && typeof d === 'object' && String(d['@type'] || '').includes('QuotaFailure')
    )?.violations?.[0];
    const quotaMetric = String(quotaViolation?.quotaMetric || '').toLowerCase();
    const quotaId = String(quotaViolation?.quotaId || '').toLowerCase();
    const violationDesc = String(quotaViolation?.description || '').toLowerCase();

    // Check for RetryInfo (provider-supplied retry delay, e.g. "12s" or "60s")
    const retryInfo = details.find((d: any) =>
      d && typeof d === 'object' && String(d['@type'] || '').includes('RetryInfo')
    );
    const retryDelay = typeof retryInfo?.retryDelay === 'string' ? retryInfo.retryDelay : undefined;

    // Distinguish per-minute / temporary rate limits from daily / project-level quota limits
    const isPerMinuteRateLimit =
      Boolean(retryDelay) ||
      message.includes('per minute') ||
      message.includes('per_minute') ||
      quotaMetric.includes('per_minute') ||
      quotaMetric.includes('perminute') ||
      quotaId.includes('perminute') ||
      quotaId.includes('per_minute') ||
      violationDesc.includes('per minute') ||
      violationDesc.includes('per_minute');

    const isDailyOrAccountQuota =
      !isPerMinuteRateLimit &&
      (message.includes('free_tier_requests') ||
        message.includes('per day') ||
        message.includes('per_day') ||
        message.includes('daily') ||
        message.includes('plan and billing') ||
        message.includes('exceeded your current quota') ||
        message.includes('quota exceeded') ||
        message.includes('quota_exceeded') ||
        quotaMetric.includes('free_tier_requests') ||
        quotaMetric.includes('per_day') ||
        quotaId.includes('perday') ||
        violationDesc.includes('per day'));

    if (isDailyOrAccountQuota) {
      return new AiServiceError({
        code: 'AI_QUOTA_EXCEEDED',
        statusCode: 429,
        userMessage: 'Gemini API daily request quota exceeded for your project. Please check your Google AI Studio plan and billing details, or wait for your daily quota to reset.',
        isRetryable: false,
        internalDetails: `429 Resource Exhausted / Daily Quota Exceeded (Free Tier limit reached)${quotaId ? ` [${quotaId}]` : ''}`,
        cause: err
      });
    }

    const rateLimitMessage = retryDelay
      ? `Gemini API request rate limit reached. Please wait ${retryDelay} before trying again.`
      : 'Gemini API request rate limit reached. Please wait a moment before trying again.';

    return new AiServiceError({
      code: 'AI_RATE_LIMITED',
      statusCode: 429,
      userMessage: rateLimitMessage,
      isRetryable: true,
      internalDetails: `429 Resource Exhausted / Rate Limited (temporary RPM/TPM limit)${retryDelay ? ` [retryDelay: ${retryDelay}]` : ''}`,
      cause: err
    });
  }

  // 4. Confirmed Google Upstream Overload / Unavailable (HTTP 503)
  // Only genuine Google 503 / UNAVAILABLE / high-demand signals.
  // Never label a generic network failure or bad gateway as a confirmed Google 503.
  const isGoogle503 =
    status === 503 ||
    errorStatus === 'UNAVAILABLE' ||
    message.includes('high demand') ||
    message.includes('spikes in demand') ||
    message.includes('overloaded') ||
    (message.includes('unavailable') && !message.includes('network') && !message.includes('gateway'));

  if (isGoogle503) {
    return new AiServiceError({
      code: 'AI_UPSTREAM_UNAVAILABLE',
      statusCode: 503,
      userMessage: 'Google Gemini service is temporarily overloaded or unavailable. Please retry shortly.',
      isRetryable: true,
      internalDetails: '503 Service Unavailable / Model Overloaded',
      cause: err
    });
  }

  // 5. Bad Gateway (HTTP 502)
  if (status === 502 || message.includes('bad gateway')) {
    return new AiServiceError({
      code: 'AI_BAD_GATEWAY',
      statusCode: 502,
      userMessage: 'Received an invalid response from the upstream gateway or server (HTTP 502). Please retry.',
      isRetryable: true,
      internalDetails: message || '502 Bad Gateway',
      cause: err
    });
  }

  // 6. Network Connection Error
  if (
    message.includes('econnrefused') ||
    message.includes('econnreset') ||
    message.includes('enotfound') ||
    message.includes('fetch failed') ||
    message.includes('failed to fetch') ||
    message.includes('network error')
  ) {
    return new AiServiceError({
      code: 'AI_NETWORK_ERROR',
      statusCode: 503,
      userMessage: 'A network error occurred while communicating with the AI service. Please check your connection.',
      isRetryable: true,
      internalDetails: message.slice(0, 200),
      cause: err
    });
  }

  // 7. Default Fallback Internal Error
  return new AiServiceError({
    code: 'AI_INTERNAL_ERROR',
    statusCode: 500,
    userMessage: 'An internal error occurred while communicating with the AI service.',
    isRetryable: false,
    internalDetails: message.slice(0, 200),
    cause: err
  });
}
