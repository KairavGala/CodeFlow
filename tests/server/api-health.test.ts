import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import healthHandler from '../../api/ai/health.js';

function createMockReqRes(method = 'GET') {
  const req: any = {
    method,
    headers: {}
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

describe('Health Endpoint: GET /api/ai/health', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('rejects POST requests with 405 Method Not Allowed', async () => {
    const { req, res } = createMockReqRes('POST');
    await healthHandler(req, res);

    expect(res.statusCode).toBe(405);
    expect(res.body.error.code).toBe('METHOD_NOT_ALLOWED');
    expect(res.headers['Allow']).toBe('GET, HEAD');
  });

  it('returns safe diagnostic payload with status ok when configured', async () => {
    process.env.GEMINI_API_KEY = 'valid_secret_key_12345';
    process.env.GEMINI_MODEL = 'gemini-3.8-flash';
    process.env.AI_REQUEST_DEADLINE_MS = '9000';

    const { req, res } = createMockReqRes('GET');
    await healthHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.configured).toBe(true);
    expect(res.body.model).toBe('gemini-3.8-flash');
    expect(res.body.deadlineMs).toBe(9000);
    expect(res.body).not.toHaveProperty('apiKey');
    expect(JSON.stringify(res.body)).not.toContain('valid_secret_key');
  });

  it('returns misconfigured status (503) when API key is missing', async () => {
    delete process.env.GEMINI_API_KEY;

    const { req, res } = createMockReqRes('GET');
    await healthHandler(req, res);

    expect(res.statusCode).toBe(503);
    expect(res.body.status).toBe('misconfigured');
    expect(res.body.configured).toBe(false);
  });
});
