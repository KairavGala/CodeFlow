/**
 * CodeFlow — Frontend AI Client (M5)
 * 
 * Manages communication with /api/ai/explain and /api/ai/health under strict
 * 12-second client-side timeout guards and classified error mapping.
 */

import {
  AiExplainRequest,
  AiExplainResponse,
  HealthResponse
} from '../../server/schemas/ai.js';

export const CLIENT_TIMEOUT_MS = 16000;

export interface AiClientResult<T> {
  success: boolean;
  data: T;
  metadata?: {
    durationMs?: number;
    model?: string;
    attempts?: number;
    requestId?: string;
  };
}

export class AiClientError extends Error {
  public readonly code: string;
  public readonly isRetryable: boolean;
  public readonly statusCode?: number;
  public readonly requestId?: string;

  constructor(
    message: string,
    options: {
      code: string;
      isRetryable?: boolean;
      statusCode?: number;
      requestId?: string;
    }
  ) {
    super(message);
    this.name = 'AiClientError';
    this.code = options.code;
    this.isRetryable = options.isRetryable ?? false;
    this.statusCode = options.statusCode;
    this.requestId = options.requestId;
    Object.setPrototypeOf(this, AiClientError.prototype);
  }
}

/**
 * Dispatches an explanation request to /api/ai/explain with 12s timeout protection.
 */
export async function explainExecution(
  request: AiExplainRequest,
  options?: { timeoutMs?: number; signal?: AbortSignal }
): Promise<AiClientResult<AiExplainResponse>> {
  const timeoutMs = options?.timeoutMs ?? CLIENT_TIMEOUT_MS;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort(new Error(`CLIENT_TIMEOUT`));
  }, timeoutMs);

  // Link external abort signal if provided
  if (options?.signal) {
    if (options.signal.aborted) {
      controller.abort(new Error('REQUEST_CANCELLED'));
    } else {
      options.signal.addEventListener('abort', () => controller.abort(new Error('REQUEST_CANCELLED')));
    }
  }

  try {
    const response = await fetch('/api/ai/explain', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(request),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    let json: any = null;
    try {
      json = await response.json();
    } catch {
      // Failed to parse JSON response body (e.g. Vercel edge 504 FUNCTION_INVOCATION_TIMEOUT plain text / HTML)
      if (response.status === 504) {
        throw new AiClientError(
          'The AI request timed out before the server could finish generating an explanation (HTTP 504).',
          {
            code: 'AI_TIMEOUT',
            statusCode: 504,
            isRetryable: true
          }
        );
      }

      if (response.status === 502) {
        throw new AiClientError(
          'Bad gateway response from the server (HTTP 502). Please retry.',
          {
            code: 'AI_BAD_GATEWAY',
            statusCode: 502,
            isRetryable: true
          }
        );
      }

      if (response.status === 503) {
        throw new AiClientError(
          'The AI service is temporarily unavailable (HTTP 503). Please retry shortly.',
          {
            code: 'SERVICE_UNAVAILABLE',
            statusCode: 503,
            isRetryable: true
          }
        );
      }

      throw new AiClientError(
        `Failed to parse response from AI service (status ${response.status}).`,
        {
          code: 'AI_RESPONSE_PARSE_ERROR',
          statusCode: response.status,
          isRetryable: response.status >= 500
        }
      );
    }

    if (!response.ok || !json.success) {
      const errPayload = json?.error || {};
      const code =
        errPayload.code ||
        (response.status === 504
          ? 'AI_TIMEOUT'
          : `HTTP_${response.status}`);
      const message =
        errPayload.message ||
        `AI service returned status ${response.status}.`;
      const isRetryable =
        errPayload.isRetryable ?? (response.status === 429 || response.status === 503 || response.status === 504);

      throw new AiClientError(message, {
        code,
        isRetryable,
        statusCode: response.status,
        requestId: errPayload.requestId
      });
    }

    return {
      success: true,
      data: json.data,
      metadata: json.metadata
    };
  } catch (err: any) {
    clearTimeout(timeoutId);

    if (err instanceof AiClientError) {
      throw err;
    }

    if (err.name === 'AbortError' || err.message === 'CLIENT_TIMEOUT' || err.message === 'REQUEST_CANCELLED' || controller.signal.aborted) {
      if (options?.signal?.aborted || err.message === 'REQUEST_CANCELLED') {
        throw new AiClientError(
          'Explanation request was cancelled by user.',
          {
            code: 'REQUEST_CANCELLED',
            isRetryable: true
          }
        );
      }

      throw new AiClientError(
        `The explanation request timed out after ${Math.round(timeoutMs / 1000)} seconds. The AI service may be experiencing high queue latency.`,
        {
          code: 'CLIENT_TIMEOUT',
          isRetryable: true
        }
      );
    }

    throw new AiClientError(
      err.message || 'Network error occurred while connecting to CodeFlow AI service.',
      {
        code: 'NETWORK_ERROR',
        isRetryable: true
      }
    );
  }
}

/**
 * Checks AI service configuration and health status.
 * Parses structured JSON payloads even on HTTP 503 (misconfigured server key)
 * so UI surfaces accurately distinguish missing configuration from network failures.
 */
export async function checkAiHealth(): Promise<HealthResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch('/api/ai/health', { signal: controller.signal });
    clearTimeout(timeoutId);

    let json: any = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }

    if (json && typeof json.configured === 'boolean') {
      return json as HealthResponse;
    }

    if (!res.ok) {
      throw new Error(`Health check returned status ${res.status}`);
    }

    throw new Error('Invalid health check response payload');
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err instanceof AiClientError) {
      throw err;
    }
    throw new AiClientError(err?.message || 'AI health check failed', {
      code: 'HEALTH_CHECK_FAILED',
      isRetryable: true
    });
  }
}
