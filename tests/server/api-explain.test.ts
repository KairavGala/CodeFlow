import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import explainHandler from '../../api/ai/explain.js';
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

const SAMPLE_PAYLOAD = {
  questionType: 'step',
  userPrompt: 'What does this step do?',
  context: {
    sourceCode: 'let x = 10;\nx = x + 5;',
    currentStep: 1,
    totalSteps: 2,
    currentEvent: {
      type: 'variable_reassign',
      description: "Variable 'x' reassigned from 10 to 15",
      location: { line: 2, column: 0 },
      variable: 'x',
      oldValue: 10,
      value: 15
    },
    activeLine: 2,
    activeColumn: 0,
    previousEvents: [
      { type: 'variable_init', description: "Variable 'x' initialized to 10", step: 0 }
    ],
    nextEvents: [],
    variables: {
      x: { kind: 'let', state: 'initialized', value: 15, scopeName: 'global' }
    },
    callStack: [
      { functionName: '(global)', frameId: 'frame-0', line: 2 }
    ],
    heapEntities: {},
    consoleOutput: [],
    error: null
  }
};

describe('Explanation Endpoint: POST /api/ai/explain', () => {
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
    await explainHandler(req, res);

    expect(res.statusCode).toBe(405);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('METHOD_NOT_ALLOWED');
  });

  it('returns 401 when API key is unconfigured', async () => {
    delete process.env.GEMINI_API_KEY;

    const { req, res } = createMockReqRes('POST', SAMPLE_PAYLOAD);
    await explainHandler(req, res);

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('AI_AUTH_ERROR');
  });

  it('validates request payload and rejects missing or malformed fields with 400', async () => {
    process.env.GEMINI_API_KEY = 'test_key';

    // Missing context
    const { req, res } = createMockReqRes('POST', { questionType: 'step' });
    await explainHandler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_REQUEST');
  });

  it('returns 200 with structured explanation on success', async () => {
    process.env.GEMINI_API_KEY = 'test_key';

    const mockResult = {
      data: {
        directExplanation: "Variable 'x' was updated with the new value 15.",
        reasoningSteps: [
          'Evaluated right-hand expression x + 5 (10 + 5 = 15)',
          'Mutated variable x in the global scope'
        ],
        connectionToExecution: "Line 2 updated 'x' from 10 to 15.",
        jsConcept: 'Variable Reassignment',
        takeaway: 'let bindings allow mutable reassignment of values.'
      },
      durationMs: 350,
      model: 'gemini-3.8-flash',
      attempts: 1
    };

    vi.spyOn(geminiService, 'generateStructured').mockResolvedValueOnce(mockResult as any);

    const { req, res } = createMockReqRes('POST', SAMPLE_PAYLOAD);
    await explainHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.directExplanation).toContain("Variable 'x' was updated");
    expect(res.body.data.jsConcept).toBe('Variable Reassignment');
    expect(res.body.metadata.attempts).toBe(1);
  });

  it('maps AiServiceError correctly to classified HTTP status codes', async () => {
    process.env.GEMINI_API_KEY = 'test_key';

    vi.spyOn(geminiService, 'generateStructured').mockRejectedValueOnce(
      new AiServiceError({
        code: 'AI_UPSTREAM_UNAVAILABLE',
        userMessage: 'Google Gemini is temporarily overloaded. Please retry.',
        statusCode: 503,
        isRetryable: true
      })
    );

    const { req, res } = createMockReqRes('POST', SAMPLE_PAYLOAD);
    await explainHandler(req, res);

    expect(res.statusCode).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('AI_UPSTREAM_UNAVAILABLE');
    expect(res.body.error.isRetryable).toBe(true);
  });
});
