import { describe, it, expect } from 'vitest';
import { executeProgram } from '../../src/engine/index.js';

describe('Engine: Heap Memory, References, Arrays & Objects', () => {
  it('creates object literals and accesses properties via dot and computed bracket notation', () => {
    const code = `
      let person = {
        name: 'Kairav',
        age: 25
      };
      let dotAccess = person.name;
      let propName = 'age';
      let bracketAccess = person[propName];
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.dotAccess.value).toBe('Kairav');
    expect(res.environmentSummary.bracketAccess.value).toBe(25);
  });

  it('demonstrates reference identity and shared mutation aliasing across variables', () => {
    const code = `
      let original = { value: 10 };
      let alias = original; // Both reference the same heap object
      alias.value = 99;
      let readThroughOriginal = original.value;
      let isSameReference = original === alias;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.readThroughOriginal.value).toBe(99);
    expect(res.environmentSummary.isSameReference.value).toBe(true);
  });

  it('demonstrates array reference aliasing and mutation', () => {
    const code = `
      let list1 = [1, 2, 3];
      let list2 = list1;
      list2[0] = 500;
      let readFromList1 = list1[0];
      let len = list1.length;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.readFromList1.value).toBe(500);
    expect(res.environmentSummary.len.value).toBe(3);
  });

  it('supports deeply nested objects and arrays', () => {
    const code = `
      let data = {
        users: [
          { name: 'Alice', active: true },
          { name: 'Bob', active: false }
        ],
        metadata: {
          version: 1
        }
      };
      let firstName = data.users[0].name;
      let ver = data.metadata.version;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.firstName.value).toBe('Alice');
    expect(res.environmentSummary.ver.value).toBe(1);
  });

  it('throws TypeError when attempting to read property of null or undefined', () => {
    const codeNull = 'let n = null; n.property;';
    const resNull = executeProgram(codeNull);
    expect(resNull.success).toBe(false);
    expect(resNull.error?.category).toBe('RUNTIME_TYPE');
    expect(resNull.error?.message).toContain('Cannot read properties of null');

    const codeUndef = 'let u = undefined; u.property;';
    const resUndef = executeProgram(codeUndef);
    expect(resUndef.success).toBe(false);
    expect(resUndef.error?.category).toBe('RUNTIME_TYPE');
    expect(resUndef.error?.message).toContain('Cannot read properties of undefined');
  });

  it('throws TypeError when attempting to set property of null or undefined', () => {
    const code = 'let x = null; x.key = 123;';
    const res = executeProgram(code);
    expect(res.success).toBe(false);
    expect(res.error?.category).toBe('RUNTIME_TYPE');
    expect(res.error?.message).toContain('Cannot set property of null');
  });

  it('enforces maxHeapObjects allocation limits', () => {
    const code = `
      let objects = [];
      for (let i = 0; i < 20; i++) {
        let obj = { index: i };
      }
    `;
    const res = executeProgram(code, { limits: { maxHeapObjects: 10 } });
    expect(res.success).toBe(false);
    expect(res.error?.category).toBe('RESOURCE_LIMIT');
    expect(res.error?.message).toContain('Simulated heap memory capacity reached');
  });
});
