import { describe, it, expect } from 'vitest';
import { createInterpreter, executeProgram } from '../../src/engine/index.js';

describe('Engine: Console Capture & Execution API Contracts', () => {
  it('captures console.log output without leaking host console', () => {
    const code = `
      console.log('User logged in:', 'Alice', 42);
      console.log([1, 2, 3]);
      console.log({ a: 1, b: 'two' });
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.stdout).toHaveLength(3);

    expect(res.stdout[0].raw).toBe('User logged in: Alice 42');
    expect(res.stdout[1].raw).toBe('[ 1, 2, 3 ]');
    expect(res.stdout[2].raw).toBe('{ a: 1, b: two }');
  });

  it('safely handles circular object references in console.log without infinite loops', () => {
    const code = `
      let node = { id: 1 };
      node.self = node; // Circular reference
      console.log(node);
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.stdout[0].raw).toContain('[Circular]');
  });

  it('produces completely JSON-serializable execution result structures', () => {
    const code = `
      let x = 10;
      let obj = { nested: [1, 2, 3] };
      console.log('Result is ready');
      x + 5;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.result).toBe(15);
    expect(res.instructionCount).toBeGreaterThan(0);

    // Verify serializability
    const jsonString = JSON.stringify(res);
    expect(typeof jsonString).toBe('string');
    const parsed = JSON.parse(jsonString);
    expect(parsed.success).toBe(true);
    expect(parsed.result).toBe(15);
    expect(parsed.stdout[0].raw).toBe('Result is ready');
    expect(parsed.environmentSummary.x.value).toBe(10);
  });

  it('provides stable state through createInterpreter instance API', () => {
    const interpreter = createInterpreter({ limits: { maxInstructions: 5000 } });
    const res = interpreter.execute('let count = 42; count;');

    expect(res.success).toBe(true);
    expect(res.result).toBe(42);
    expect(interpreter.getExecutionResult()).toBe(res);
    expect((interpreter.getGlobalEnvironment().get('count') as any).value).toBe(42);
    expect(interpreter.getInstructionCount()).toBeGreaterThan(0);
  });

  it('gracefully reports runtime errors without throwing unhandled exceptions', () => {
    const code = `
      let a = 1;
      let b = a + undeclaredVariable;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
    expect(res.error?.category).toBe('RUNTIME_REFERENCE');
    expect(res.error?.message).toContain('undeclaredVariable is not defined');
    expect(res.environmentSummary.a.value).toBe(1); // previous statement preserved in environment
  });
});
