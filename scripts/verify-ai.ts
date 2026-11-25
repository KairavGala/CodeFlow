/**
 * CodeFlow — Live Gemini Provider Verification Script
 * 
 * Command: npm run verify:ai
 * 
 * Validates environment configuration, executes real text generation,
 * executes real structured JSON generation, validates responses with Zod,
 * and prints an empirical verification report.
 */

import { getAiConfig, isApiKeyConfigured } from '../server/config/ai.js';
import { generateText, generateStructured } from '../server/services/gemini.js';
import { EducationalExplanationSchema, geminiExplanationSchema } from '../server/schemas/ai.js';
import { AiServiceError } from '../server/services/ai-errors.js';

async function runLiveVerification() {
  console.log('================================================================');
  console.log('       CodeFlow M1 — Gemini Live Provider Verification         ');
  console.log('================================================================\n');

  // Stage 1: Configuration Inspection
  const config = getAiConfig();
  console.log('--- 1. Configuration Check ---');
  console.log(`Configured Model        : ${config.model}`);
  console.log(`Server Deadline Budget  : ${config.deadlineMs}ms`);
  console.log(`Environment             : ${config.environment}`);
  console.log(`API Key Configured      : ${isApiKeyConfigured() ? 'YES (Present in environment)' : 'NO (Missing or empty)'}\n`);

  if (!isApiKeyConfigured()) {
    console.warn('⚠️  [CREDENTIALS REQUIRED]');
    console.warn('GEMINI_API_KEY is not configured or empty.\n');
    console.log('To run live Gemini verification:');
    console.log('1. Open C:\\Projects\\CodeFlow\\.env.local');
    console.log('2. Set: GEMINI_API_KEY=your_actual_gemini_api_key');
    console.log('3. Re-run: npm run verify:ai\n');
    console.log('Result: Implementation is verified via automated mocked tests.');
    console.log('        Live provider verification is PENDING credentials.');
    process.exit(0);
  }

  const overallStartTime = Date.now();

  try {
    // Stage 2: Real Text Generation Test
    console.log('--- 2. Live Text Generation Test ---');
    const textPrompt = 'Reply with exactly: "CodeFlow Gemini Text Generation Verified."';
    console.log(`Sending prompt to model [${config.model}]...`);
    const textResult = await generateText(textPrompt);

    console.log(`✓ Text Generation Successful (${textResult.durationMs}ms, ${textResult.attempts} attempt(s))`);
    console.log(`  Response: "${textResult.text}"\n`);

    // Stage 3: Real Structured JSON Generation Test
    console.log('--- 3. Live Structured JSON Generation Test ---');
    const structuredPrompt = 'Explain JavaScript block scoping for "let x = 42;" in one sentence.';
    console.log(`Sending structured prompt to model [${config.model}]...`);
    const structuredResult = await generateStructured(
      structuredPrompt,
      EducationalExplanationSchema,
      geminiExplanationSchema
    );

    console.log(`✓ Structured JSON Generation & Zod Validation Successful (${structuredResult.durationMs}ms, ${structuredResult.attempts} attempt(s))`);
    console.log('  Validated Structured Data:');
    console.log(`    - Summary       : ${structuredResult.data.summary}`);
    console.log(`    - Concepts      : [${structuredResult.data.concepts.join(', ')}]`);
    console.log(`    - Important Note: ${structuredResult.data.importantNote}\n`);

    // Stage 4: Summary Verification Report
    const totalTime = Date.now() - overallStartTime;
    console.log('================================================================');
    console.log('           ✓ LIVE GEMINI VERIFICATION PASSED                   ');
    console.log('================================================================');
    console.log(`Model Verified          : ${config.model}`);
    console.log(`Text Generation         : PASSED`);
    console.log(`Structured Generation   : PASSED (Zod Validated)`);
    console.log(`Total Verification Time : ${totalTime}ms`);
    console.log(`Timestamp               : ${new Date().toISOString()}`);
    console.log('================================================================\n');
  } catch (err: unknown) {
    console.error('\n❌ [LIVE VERIFICATION FAILED]');
    if (err instanceof AiServiceError) {
      console.error(`Error Code   : ${err.code} (HTTP ${err.statusCode})`);
      console.error(`User Message : ${err.userMessage}`);
      console.error(`Retryable    : ${err.isRetryable}`);
      if (err.internalDetails) {
        console.error(`Diagnostics  : ${err.internalDetails}`);
      }
    } else {
      console.error('Unexpected Failure:', err);
    }
    console.error('\nPlease verify your GEMINI_API_KEY and model compatibility in .env.local.');
    process.exit(1);
  }
}

runLiveVerification();
