import { describe, it, expect } from 'vitest';
import { executeProgram } from '../../src/engine/index.js';

describe('Engine: Functions, Closures, Call Stack & Recursion', () => {
  it('supports function declaration hoisting', () => {
    const code = `
      let result = square(5); // Called before declaration
      function square(n) {
        return n * n;
      }
      result;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.result).toBe(25);
  });

  it('supports function expressions assigned to variables', () => {
    const code = `
      let multiply = function(a, b) {
        return a * b;
      };
      let product = multiply(6, 7);
      product;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.result).toBe(42);
  });

  it('handles parameter-argument mismatch by defaulting omitted arguments to undefined', () => {
    const code = `
      function testParams(a, b, c) {
        return [a, b, c];
      }
      let output = testParams(10);
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    const heapObj = res.heapSummary[res.environmentSummary.output.value.replace(/\[Reference:\s*|\s*\]/g, '')];
    expect(heapObj.elements[0]).toBe(10);
    expect(heapObj.elements[1]).toBeUndefined();
    expect(heapObj.elements[2]).toBeUndefined();
  });

  it('returns undefined when a function executes without an explicit return statement', () => {
    const code = `
      function noReturn() {
        let x = 1 + 2;
      }
      let r = noReturn();
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.r.value).toBeUndefined();
  });

  it('supports lexical closures that retain outer variable bindings', () => {
    const code = `
      function createCounter(start) {
        let count = start;
        return function() {
          count++;
          return count;
        };
      }

      let counterA = createCounter(10);
      let a1 = counterA();
      let a2 = counterA();

      let counterB = createCounter(50);
      let b1 = counterB();
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.a1.value).toBe(11);
    expect(res.environmentSummary.a2.value).toBe(12);
    expect(res.environmentSummary.b1.value).toBe(51);
  });

  it('supports recursive function execution (factorial)', () => {
    const code = `
      function factorial(n) {
        if (n <= 1) {
          return 1;
        }
        return n * factorial(n - 1);
      }
      let fact5 = factorial(5);
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.fact5.value).toBe(120);
  });

  it('prevents stack overflow by aborting unbounded recursion at maxCallStackDepth', () => {
    const code = `
      function infiniteRecurse() {
        return infiniteRecurse();
      }
      infiniteRecurse();
    `;
    const res = executeProgram(code, { limits: { maxCallStackDepth: 25 } });
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
    expect(res.error?.category).toBe('RESOURCE_LIMIT');
    expect(res.error?.message).toContain('Maximum call stack depth of 25 exceeded');
  });

  it('throws TypeError when attempting to call a non-function value', () => {
    const code = `
      let notAFunction = 42;
      notAFunction();
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(false);
    expect(res.error?.category).toBe('RUNTIME_TYPE');
    expect(res.error?.message).toContain('is not a function');
  });
});
