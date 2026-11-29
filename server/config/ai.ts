/**
 * CodeFlow — Central Server-Side AI Configuration
 * 
 * Strict Single Source of Truth for Gemini API settings.
 * All access to AI environment variables and defaults is encapsulated here.
 */

import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Robust multi-path environment loader:
// Resolves .env.local both from module path (project root) and process.cwd()
function loadEnvironment(): void {
  if (typeof process === 'undefined' || !process.env) return;

  const candidateDirs: string[] = [];

  // 1. Directory derived from module path: server/config/ai.ts -> two levels up to project root
  try {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    candidateDirs.push(path.resolve(currentDir, '../..'));
  } catch {
    // ignore if import.meta.url is not available
  }

  // 2. Current working directory
  try {
    if (process.cwd()) {
      candidateDirs.push(process.cwd());
    }
  } catch {
    // ignore
  }

  for (const dir of candidateDirs) {
    const envLocal = path.resolve(dir, '.env.local');
    if (fs.existsSync(envLocal)) {
      dotenv.config({ path: envLocal });
    }
    const envDefault = path.resolve(dir, '.env');
    if (fs.existsSync(envDefault)) {
      dotenv.config({ path: envDefault });
    }
  }
}

loadEnvironment();

export interface AiConfig {
  apiKey: string;
  model: string;
  deadlineMs: number;
  singleAttemptMaxMs: number;
  minRetryBudgetMs: number;
  reserveBufferMs: number;
  maxAttempts: number;
  environment: string;
}

export function getAiConfig(): AiConfig {
  const rawKey = process.env.GEMINI_API_KEY || '';
  // Strip surrounding quotes if present (e.g. GEMINI_API_KEY="AIza...") and trim whitespace
  const apiKey = rawKey.trim().replace(/^['"](.*)['"]$/, '$1').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();
  
  const rawDeadline = process.env.AI_REQUEST_DEADLINE_MS;
  const parsedDeadline = rawDeadline ? parseInt(rawDeadline, 10) : NaN;
  const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV === 'production');
  
  // Enforce hosting limits: on Vercel (maxDuration: 15s), clamp to at most 14,000ms with 1,000ms reserve buffer.
  // In local development, allow configurable deadlines up to 120,000ms without artificial hosting caps.
  let deadlineMs = isNaN(parsedDeadline) || parsedDeadline < 3000 ? 9000 : parsedDeadline;
  if (isVercel) {
    deadlineMs = Math.min(14000, deadlineMs);
  }

  const parsedSingleAttempt = parseInt(process.env.AI_SINGLE_ATTEMPT_MAX_MS || '', 10);
  let singleAttemptMaxMs = 5000;
  if (!isNaN(parsedSingleAttempt) && parsedSingleAttempt >= 1000) {
    singleAttemptMaxMs = parsedSingleAttempt;
  } else if (isVercel) {
    singleAttemptMaxMs = 13000;
  } else if (rawDeadline && !isNaN(parsedDeadline)) {
    singleAttemptMaxMs = Math.min(120000, Math.max(5000, deadlineMs - 1000));
  }

  const environment = process.env.VERCEL_ENV || process.env.NODE_ENV || 'development';

  return {
    apiKey,
    model,
    deadlineMs,
    singleAttemptMaxMs,
    minRetryBudgetMs: 2500,
    reserveBufferMs: 1000,
    maxAttempts: 3,
    environment
  };
}

export function isApiKeyConfigured(): boolean {
  const { apiKey } = getAiConfig();
  return Boolean(apiKey && apiKey.length > 5 && apiKey !== 'your_gemini_api_key_here');
}

export function getSafeConfigSummary() {
  const config = getAiConfig();
  return {
    isConfigured: isApiKeyConfigured(),
    model: config.model,
    deadlineMs: config.deadlineMs,
    environment: config.environment
  };
}
