/**
 * CodeFlow — Server-Side Text Generation Endpoint
 * 
 * Route: POST /api/ai/generate
 * 
 * Accepts a prompt string and executes text generation via Google Gemini
 * under strict server-side deadline budgets and classified error handling.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isApiKeyConfigured } from '../../server/config/ai.js';
import { generateText } from '../../server/services/gemini.js';
import { AiServiceError } from '../../server/services/ai-errors.js';
import { z } from 'zod';

const GenerateRequestSchema = z.object({
  prompt: z.string().min(1, 'Prompt cannot be empty').max(10000, 'Prompt exceeds max length')
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const requestId = `gen-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  // 1. Method Guard: POST only
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      success: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Only POST requests are permitted on /api/ai/generate',
        requestId
      }
    });
  }

  // 2. Auth Guard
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

  // 3. Body Validation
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

  const parseResult = GenerateRequestSchema.safeParse(body || {});
  if (!parseResult.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REQUEST_BODY',
        message: 'Invalid generation request parameters.',
        details: parseResult.error.format(),
        requestId
      }
    });
  }

  try {
    const result = await generateText(parseResult.data.prompt, { requestId });
    return res.status(200).json({
      success: true,
      text: result.text,
      metadata: {
        durationMs: result.durationMs,
        model: result.model,
        attempts: result.attempts,
        requestId
      }
    });
  } catch (err: unknown) {
    if (err instanceof AiServiceError) {
      return res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.userMessage,
          isRetryable: err.isRetryable,
          requestId
        }
      });
    }

    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected internal error occurred while generating content.',
        details: message,
        requestId
      }
    });
  }
}
