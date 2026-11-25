/**
 * CodeFlow Academy — Real Interpreter Prediction Engine Tests
 * 
 * Verifies that the prediction challenge evaluator accurately runs code
 * on CodeFlow's M2/M3 interpreter and correctly compares user predictions
 * against real runtime values (variables, branches, loops, returns, references).
 */

import { describe, it, expect } from 'vitest';
import { evaluatePrediction } from '../../src/academy/predictionEvaluator.js';
import { getLessonById } from '../../src/academy/curriculum.js';

describe('CodeFlow Academy — Prediction Challenge Evaluator', () => {
  it('should evaluate variable value prediction correctly (Foundations-1)', () => {
    const lesson = getLessonById('foundations-1')!;
    const challenge = lesson.prediction;

    // Correct option
    const resultCorrect = evaluatePrediction(challenge, challenge.correctOptionId);
    expect(resultCorrect.isCorrect).toBe(true);
    expect(resultCorrect.actualRuntimeValue).toBe(55);
    expect(resultCorrect.evaluatedExplanation).toContain('Correct!');

    // Incorrect option
    const wrongOpt = challenge.options.find((o) => o.id !== challenge.correctOptionId)!;
    const resultWrong = evaluatePrediction(challenge, wrongOpt.id);
    expect(resultWrong.isCorrect).toBe(false);
    expect(resultWrong.actualRuntimeValue).toBe(55);
    expect(resultWrong.evaluatedExplanation).toContain('Not quite');
  });

  it('should evaluate branch taken prediction correctly (Foundations-4)', () => {
    const lesson = getLessonById('foundations-4')!;
    const challenge = lesson.prediction;

    const result = evaluatePrediction(challenge, challenge.correctOptionId);
    expect(result.isCorrect).toBe(true);
    expect(result.actualRuntimeValue).toBe('else');
  });

  it('should evaluate loop iterations prediction correctly (Control-Flow-3)', () => {
    const lesson = getLessonById('control-flow-3')!;
    const challenge = lesson.prediction;

    const result = evaluatePrediction(challenge, challenge.correctOptionId);
    expect(result.isCorrect).toBe(true);
    expect(result.actualRuntimeValue).toBe(3);
  });

  it('should evaluate function return value prediction correctly (Functions-1)', () => {
    const lesson = getLessonById('functions-1')!;
    const challenge = lesson.prediction;

    const result = evaluatePrediction(challenge, challenge.correctOptionId);
    expect(result.isCorrect).toBe(true);
    expect(result.actualRuntimeValue).toBe(14);
  });

  it('should evaluate closure return value prediction correctly (Functions-3)', () => {
    const lesson = getLessonById('functions-3')!;
    const challenge = lesson.prediction;

    const result = evaluatePrediction(challenge, challenge.correctOptionId);
    expect(result.isCorrect).toBe(true);
    expect(result.actualRuntimeValue).toBe(2);
  });

  it('should evaluate recursion return value prediction correctly (Functions-4)', () => {
    const lesson = getLessonById('functions-4')!;
    const challenge = lesson.prediction;

    const result = evaluatePrediction(challenge, challenge.correctOptionId);
    expect(result.isCorrect).toBe(true);
    expect(result.actualRuntimeValue).toBe(6);
  });

  it('should evaluate reference equality prediction correctly (Data-Structures-3)', () => {
    const lesson = getLessonById('data-structures-3')!;
    const challenge = lesson.prediction;

    const result = evaluatePrediction(challenge, challenge.correctOptionId);
    expect(result.isCorrect).toBe(true);
    expect(result.actualRuntimeValue).toBe(true);
  });

  it('should evaluate nested object property prediction correctly (Data-Structures-4)', () => {
    const lesson = getLessonById('data-structures-4')!;
    const challenge = lesson.prediction;

    const result = evaluatePrediction(challenge, challenge.correctOptionId);
    expect(result.isCorrect).toBe(true);
    expect(result.actualRuntimeValue).toBe('Liam');
  });
});
