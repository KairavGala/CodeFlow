/**
 * CodeFlow — Safe AI Health & Configuration Diagnostic Endpoint
 * 
 * Route: GET /api/ai/health
 * 
 * Reports whether server-side credentials and model are configured without
 * exposing secrets or dispatching external AI generation calls.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSafeConfigSummary, isApiKeyConfigured } from '../../server/config/ai.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Restrict to GET / HEAD methods
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({
      success: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Only GET requests are permitted on /api/ai/health'
      }
    });
  }

  const summary = getSafeConfigSummary();
  const configured = isApiKeyConfigured();

  const responseBody = {
    status: configured ? 'ok' : 'misconfigured',
    configured,
    model: summary.model,
    deadlineMs: summary.deadlineMs,
    environment: summary.environment,
    timestamp: new Date().toISOString()
  };

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.status(configured ? 200 : 503).json(responseBody);
}
