import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import generateHandler from '../../api/ai/generate.js';
import * as geminiService from '../../server/services/gemini.js';
import { AiServiceError } from '../../server/services/ai-errors.js';

function createMockReqRes(method = 'POST', body: any = {}) {
  const req: any = {
    method,
    headers: {},
    body
  };

  const res: any = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader: (k: string, v: string) => {
      res.headers[k] = v;
      return res;
    },
    status: (code: number) => {
      res.statusCode = code;
      return res;
    },
    json: (payload: any) => {
      res.body = payload;
      return res;
    }
  };

  return { req, res };
}

describe('Generation Endpoint: POST /api/ai/generate', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('rejects GET requests with 405 Method Not Allowed', async () => {
    const { req, res } = createMockReqRes('GET');
    await generateHandler(req, res);

    expect(res.statusCode).toBe(405);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('METHOD_NOT_ALLOWED');
  });

  it('returns 401 when API key is unconfigured', async () => {
    delete process.env.GEMINI_API_KEY;

    const { req, res } = createMockReqRes('POST', { prompt: 'Hello' });
    await generateHandler(req, res);

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('AI_AUTH_ERROR');
  });

  it('validates request payload and rejects empty prompt with 400', async () => {
    process.env.GEMINI_API_KEY = 'test_key';

    const { req, res } = createMockReqRes('POST', { prompt: '' });
    await generateHandler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_REQUEST_BODY');
  });

  it('returns 200 with generated text on success', async () => {
    process.env.GEMINI_API_KEY = 'test_key';

    const mockResult = {
      text: 'JavaScript execution is deterministic.',
      durationMs: 250,
      model: 'gemini-3.8-flash',
      attempts: 1
    };

    vi.spyOn(geminiService, 'generateText').mockResolvedValueOnce(mockResult as any);

    const { req, res } = createMockReqRes('POST', { prompt: 'Explain JS' });
    await generateHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.text).toBe('JavaScript execution is deterministic.');
    expect(res.body.metadata.attempts).toBe(1);
  });

  it('maps AiServiceError correctly to classified HTTP status codes', async () => {
    process.env.GEMINI_API_KEY = 'test_key';

    vi.spyOn(geminiService, 'generateText').mockRejectedValueOnce(
      new AiServiceError({
        code: 'AI_UPSTREAM_UNAVAILABLE',
        userMessage: 'Service overloaded',
        statusCode: 503,
        isRetryable: true
      })
    );

    const { req, res } = createMockReqRes('POST', { prompt: 'Test error' });
    await generateHandler(req, res);

    expect(res.statusCode).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('AI_UPSTREAM_UNAVAILABLE');
    expect(res.body.error.isRetryable).toBe(true);
  });
});
