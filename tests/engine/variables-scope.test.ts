import { describe, it, expect } from 'vitest';
import { executeProgram } from '../../src/engine/index.js';

describe('Engine: Variables, Scoping & TDZ Semantics', () => {
  it('correctly creates and reassigns let variables', () => {
    const code = `
      let x = 10;
      x = 25;
      x;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.result).toBe(25);
    expect(res.environmentSummary.x.value).toBe(25);
  });

  it('enforces block scoping for let and const', () => {
    const code = `
      let outside = 'global';
      {
        let inside = 'block';
      }
      inside;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
    expect(res.error?.category).toBe('RUNTIME_REFERENCE');
    expect(res.error?.message).toContain('inside is not defined');
  });

  it('supports variable shadowing in nested blocks', () => {
    const code = `
      let val = 100;
      let innerVal = 0;
      {
        let val = 200; // shadows outer val
        innerVal = val;
      }
      val; // outer val remains 100
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.result).toBe(100);
    expect(res.environmentSummary.val.value).toBe(100);
    expect(res.environmentSummary.innerVal.value).toBe(200);
  });

  it('enforces Temporal Dead Zone (TDZ) for let variables', () => {
    const code = `
      let a = x; // TDZ access of x before declaration
      let x = 42;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(false);
    expect(res.error?.category).toBe('RUNTIME_REFERENCE');
    expect(res.error?.message).toContain("Cannot access 'x' before initialization");
  });

  it('enforces Temporal Dead Zone (TDZ) for const variables', () => {
    const code = `
      const a = c;
      const c = 99;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(false);
    expect(res.error?.category).toBe('RUNTIME_REFERENCE');
    expect(res.error?.message).toContain("Cannot access 'c' before initialization");
  });

  it('throws TypeError on const reassignment', () => {
    const code = `
      const pi = 3.14;
      pi = 3.14159;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(false);
    expect(res.error?.category).toBe('RUNTIME_TYPE');
    expect(res.error?.message).toContain('Assignment to constant variable');
  });

  it('rejects duplicate let declaration in the same scope', () => {
    const code = `
      let x = 1;
      let x = 2;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(false);
    expect(res.error?.message).toContain("Identifier 'x' has already been declared");
  });

  it('correctly hoists var declarations with initial value of undefined', () => {
    const code = `
      let before = hoisted;
      var hoisted = 123;
      let after = hoisted;
      before;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.before.value).toBeUndefined();
    expect(res.environmentSummary.after.value).toBe(123);
  });

  it('hoists var out of nested block statements to the enclosing scope', () => {
    const code = `
      {
        var leaked = 'visible outside block';
      }
      leaked;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.result).toBe('visible outside block');
    expect(res.environmentSummary.leaked.value).toBe('visible outside block');
  });

  it('traverses parent scopes to mutate outer variables', () => {
    const code = `
      let count = 0;
      {
        {
          count = count + 5;
        }
      }
      count;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.result).toBe(5);
  });
});
