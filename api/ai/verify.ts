/**
 * CodeFlow — Protected AI Model Verification Endpoint
 * 
 * Route: POST /api/ai/verify
 * 
 * Executes real live text and structured generation tests using the configured
 * server-side model. Restricted to local development and non-production environments.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAiConfig, isApiKeyConfigured } from '../../server/config/ai.js';
import { generateText, generateStructured } from '../../server/services/gemini.js';
import { EducationalExplanationSchema, geminiExplanationSchema, VerifyRequestSchema } from '../../server/schemas/ai.js';
import { AiServiceError } from '../../server/services/ai-errors.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const requestId = `verify-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  // 1. Method Guard: POST only
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      success: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Only POST requests are permitted on /api/ai/verify',
        requestId
      }
    });
  }

  // 2. Environment Access Guard: Restrict in production unless explicitly enabled
  const config = getAiConfig();
  const isProduction = config.environment === 'production' || process.env.VERCEL_ENV === 'production';
  const isDiagnosticsExplicitlyEnabled = process.env.ENABLE_DIAGNOSTICS_ENDPOINT === 'true';

  if (isProduction && !isDiagnosticsExplicitlyEnabled) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'ACCESS_DENIED',
        message: 'Verification endpoint is disabled in production environments for security.',
        requestId
      }
    });
  }

  // 3. Configuration Check
  if (!isApiKeyConfigured()) {
    const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV === 'production');
    const message = isVercel
      ? 'GEMINI_API_KEY is not configured on the server. Please add GEMINI_API_KEY to your Vercel Project Settings > Environment Variables.'
      : 'GEMINI_API_KEY is not configured on the server. Please configure .env.local.';

    return res.status(401).json({
      success: false,
      error: {
        code: 'AI_AUTH_ERROR',
        message,
        requestId
      }
    });
  }

  // 4. Request Body Validation
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_JSON',
          message: 'Request body must be valid JSON.',
          requestId
        }
      });
    }
  }

  const parseResult = VerifyRequestSchema.safeParse(body || {});
  if (!parseResult.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REQUEST_BODY',
        message: 'Invalid verification request parameters.',
        details: parseResult.error.format(),
        requestId
      }
    });
  }

  const startTime = Date.now();

  try {
    // 5. Test 1: Real Text Generation
    const textPrompt = parseResult.data.prompt || 'Confirm that you are functional by replying with the single word: "READY".';
    const textResult = await generateText(textPrompt, { requestId });

    // 6. Test 2: Real Structured JSON Generation (if enabled)
    let structuredResult = null;
    if (parseResult.data.testStructured) {
      const structuredPrompt = 'Explain JavaScript variable hoisting for the statement "var x = 10;".';
      structuredResult = await generateStructured(
        structuredPrompt,
        EducationalExplanationSchema,
        geminiExplanationSchema,
        { requestId }
      );
    }

    return res.status(200).json({
      success: true,
      model: config.model,
      durationMs: Date.now() - startTime,
      textVerification: {
        status: 'PASSED',
        durationMs: textResult.durationMs,
        responseSample: textResult.text.slice(0, 100)
      },
      structuredVerification: structuredResult
        ? {
            status: 'PASSED',
            durationMs: structuredResult.durationMs,
            validatedData: structuredResult.data
          }
        : { status: 'SKIPPED' },
      requestId
    });
  } catch (err: unknown) {
    if (err instanceof AiServiceError) {
      return res.status(err.statusCode).json(err.toClientResponse(requestId));
    }

    return res.status(500).json({
      success: false,
      error: {
        code: 'AI_INTERNAL_ERROR',
        message: 'An unexpected error occurred during AI verification.',
        requestId
      }
    });
  }
}
