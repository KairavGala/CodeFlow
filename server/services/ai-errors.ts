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

  // Handle AbortError / Timeout
  if (
    err instanceof Error &&
    (err.name === 'AbortError' ||
      err.message.toLowerCase().includes('abort') ||
      err.message.toLowerCase().includes('timeout') ||
      err.message.toLowerCase().includes('deadline'))
  ) {
    return new AiServiceError({
      code: 'AI_TIMEOUT',
      statusCode: 504,
      userMessage: 'The AI request timed out. Please try again.',
      isRetryable: false,
      internalDetails: err.message,
      cause: err
    });
  }

  // Inspect error objects for HTTP status or message indicators
  const errObj = (err && typeof err === 'object') ? (err as Record<string, any>) : {};
  const status = Number(
    errObj.status ||
    errObj.statusCode ||
    errObj.httpStatus ||
    errObj.error?.code ||
    errObj.response?.status ||
    0
  );
  const message = String(
    errObj.message ||
    errObj.error?.message ||
    err ||
    ''
  ).toLowerCase();
  const errorStatus = String(errObj.error?.status || '').toUpperCase();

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

  // 3. Quota Exceeded & Rate Limits (Retryable if budget permits)
  if (status === 429 || errorStatus === 'RESOURCE_EXHAUSTED' || message.includes('resource_exhausted') || message.includes('quota') || message.includes('rate limit')) {
    return new AiServiceError({
      code: 'AI_QUOTA_EXCEEDED',
      statusCode: 429,
      userMessage: 'Gemini API quota or rate limit exceeded. Please wait a moment and try again.',
      isRetryable: true,
      internalDetails: '429 Resource Exhausted / Rate Limited',
      cause: err
    });
  }

  // 4. Upstream Server Unavailable (Retryable if budget permits)
  if (
    status === 503 ||
    status === 502 ||
    errorStatus === 'UNAVAILABLE' ||
    message.includes('unavailable') ||
    message.includes('overloaded') ||
    message.includes('high demand') ||
    message.includes('spikes in demand') ||
    message.includes('service unavailable')
  ) {
    return new AiServiceError({
      code: 'AI_UPSTREAM_UNAVAILABLE',
      statusCode: 503,
      userMessage: 'Google Gemini service is temporarily overloaded or unavailable. Please retry shortly.',
      isRetryable: true,
      internalDetails: '503 Service Unavailable',
      cause: err
    });
  }

  // 5. Default Fallback Internal Error
  return new AiServiceError({
    code: 'AI_INTERNAL_ERROR',
    statusCode: 500,
    userMessage: 'An internal error occurred while communicating with the AI service.',
    isRetryable: false,
    internalDetails: message.slice(0, 200),
    cause: err
  });
}
