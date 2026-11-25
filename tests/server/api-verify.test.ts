import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import verifyHandler from '../../api/ai/verify.js';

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

describe('Verification Endpoint: POST /api/ai/verify', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('rejects GET requests with 405 Method Not Allowed', async () => {
    const { req, res } = createMockReqRes('GET');
    await verifyHandler(req, res);

    expect(res.statusCode).toBe(405);
    expect(res.body.error.code).toBe('METHOD_NOT_ALLOWED');
  });

  it('blocks access in production when diagnostics endpoint is not explicitly enabled', async () => {
    process.env.VERCEL_ENV = 'production';
    delete process.env.ENABLE_DIAGNOSTICS_ENDPOINT;

    const { req, res } = createMockReqRes('POST');
    await verifyHandler(req, res);

    expect(res.statusCode).toBe(403);
    expect(res.body.error.code).toBe('ACCESS_DENIED');
  });

  it('returns 401 when API key is unconfigured', async () => {
    process.env.VERCEL_ENV = 'development';
    delete process.env.GEMINI_API_KEY;

    const { req, res } = createMockReqRes('POST');
    await verifyHandler(req, res);

    expect(res.statusCode).toBe(401);
    expect(res.body.error.code).toBe('AI_AUTH_ERROR');
  });

  it('validates request payload and rejects invalid types', async () => {
    process.env.VERCEL_ENV = 'development';
    process.env.GEMINI_API_KEY = 'test_valid_key';

    // prompt too long (> 300 chars)
    const { req, res } = createMockReqRes('POST', { prompt: 'a'.repeat(500) });
    await verifyHandler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe('INVALID_REQUEST_BODY');
  });
});
