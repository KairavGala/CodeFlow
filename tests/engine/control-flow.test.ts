import { describe, it, expect } from 'vitest';
import { executeProgram } from '../../src/engine/index.js';

describe('Engine: Control Flow & Loop Evaluation', () => {
  it('evaluates if, else if, and else branches correctly', () => {
    const code = `
      function classify(val) {
        let category = '';
        if (val < 0) {
          category = 'negative';
        } else if (val === 0) {
          category = 'zero';
        } else {
          category = 'positive';
        }
        return category;
      }

      let neg = classify(-5);
      let zero = classify(0);
      let pos = classify(10);
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.neg.value).toBe('negative');
    expect(res.environmentSummary.zero.value).toBe('zero');
    expect(res.environmentSummary.pos.value).toBe('positive');
  });

  it('evaluates while loop with break and continue statements', () => {
    const code = `
      let sum = 0;
      let i = 0;

      while (i < 10) {
        i++;
        if (i === 3) {
          continue; // skip adding 3
        }
        if (i === 6) {
          break; // stop at 6
        }
        sum += i;
      }
      sum;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    // i: 1 -> sum = 1
    // i: 2 -> sum = 3
    // i: 3 -> continue
    // i: 4 -> sum = 7
    // i: 5 -> sum = 12
    // i: 6 -> break
    expect(res.result).toBe(12);
    expect(res.environmentSummary.i.value).toBe(6);
  });

  it('evaluates standard for loops with lexical scope update', () => {
    const code = `
      let total = 0;
      for (let i = 1; i <= 5; i++) {
        total += i;
      }
      total;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.result).toBe(15);
    // i should not leak into global environment
    expect(res.environmentSummary.i).toBeUndefined();
  });

  it('evaluates nested loops correctly', () => {
    const code = `
      let product = 0;
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          product += 1;
        }
      }
      product;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.result).toBe(9);
  });

  it('aborts infinite while loops deterministically under instruction budget limit', () => {
    const code = `
      let counter = 0;
      while (true) {
        counter++;
      }
    `;
    const res = executeProgram(code, { limits: { maxInstructions: 500 } });
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
    expect(res.error?.category).toBe('RESOURCE_LIMIT');
    expect(res.error?.message).toContain('Maximum instruction count exceeded');
    expect(res.instructionCount).toBeGreaterThan(500);
  });

  it('aborts infinite for loops deterministically under instruction budget limit', () => {
    const code = `
      for (let i = 0; ; i++) {
        // infinite loop
      }
    `;
    const res = executeProgram(code, { limits: { maxInstructions: 300 } });
    expect(res.success).toBe(false);
    expect(res.error?.category).toBe('RESOURCE_LIMIT');
  });
});
