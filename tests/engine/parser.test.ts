import { describe, it, expect } from 'vitest';
import { parseProgram } from '../../src/engine/parser/parse.js';
import { ParserError, UnsupportedSyntaxError, ResourceLimitError } from '../../src/engine/errors/InterpreterError.js';

describe('Engine: Parser & AST Validation Subsystem', () => {
  it('successfully parses valid supported JavaScript and preserves line/column locations', () => {
    const code = 'let x = 10;\nconst y = 20;\nlet sum = x + y;';
    const result = parseProgram(code);

    expect(result.ast).toBeDefined();
    expect(result.ast.type).toBe('File');
    expect(result.ast.program.body).toHaveLength(3);

    const firstStmt = result.ast.program.body[0];
    expect(firstStmt.loc.start.line).toBe(1);
    expect(firstStmt.loc.start.column).toBe(0);

    const secondStmt = result.ast.program.body[1];
    expect(secondStmt.loc.start.line).toBe(2);
    expect(secondStmt.loc.start.column).toBe(0);
  });

  it('detects syntax errors and reports exact line, column and category', () => {
    const invalidCode = 'let x = ;';
    expect(() => parseProgram(invalidCode)).toThrowError(ParserError);

    try {
      parseProgram(invalidCode);
    } catch (err: any) {
      expect(err).toBeInstanceOf(ParserError);
      expect(err.category).toBe('SYNTAX');
      expect(err.location).toBeDefined();
      expect(err.location.line).toBe(1);
      expect(err.location.column).toBe(8);
      expect(err.message).toContain('Unexpected token');
    }
  });

  it('rejects unsupported classes with an educational message', () => {
    const code = 'class Animal {}';
    expect(() => parseProgram(code)).toThrowError(UnsupportedSyntaxError);

    try {
      parseProgram(code);
    } catch (err: any) {
      expect(err.category).toBe('UNSUPPORTED');
      expect(err.message).toContain('Classes are not supported');
      expect(err.location.line).toBe(1);
    }
  });

  it('rejects async/await syntax with an informative message', () => {
    const code = 'async function fetchUser() {}';
    expect(() => parseProgram(code)).toThrowError(UnsupportedSyntaxError);

    try {
      parseProgram(code);
    } catch (err: any) {
      expect(err.category).toBe('UNSUPPORTED');
      expect(err.message).toContain('async/await is not supported');
    }
  });

  it('rejects generator functions (yield)', () => {
    const code = 'function* gen() { yield 1; }';
    expect(() => parseProgram(code)).toThrowError(UnsupportedSyntaxError);
  });

  it('rejects try/catch statements', () => {
    const code = 'try { let a = 1; } catch (e) {}';
    expect(() => parseProgram(code)).toThrowError(UnsupportedSyntaxError);
  });

  it('rejects switch statements and guides towards if/else', () => {
    const code = 'switch (x) { case 1: break; }';
    try {
      parseProgram(code);
    } catch (err: any) {
      expect(err).toBeInstanceOf(UnsupportedSyntaxError);
      expect(err.message).toContain('switch statements are not supported; use if/else if');
    }
  });

  it('rejects arrow functions and guides towards function declarations or expressions', () => {
    const code = 'const add = (a, b) => a + b;';
    try {
      parseProgram(code);
    } catch (err: any) {
      expect(err).toBeInstanceOf(UnsupportedSyntaxError);
      expect(err.message).toContain('Arrow functions are not supported');
    }
  });

  it('rejects destructuring patterns', () => {
    const code = 'const [first, second] = [1, 2];';
    expect(() => parseProgram(code)).toThrowError(UnsupportedSyntaxError);
  });

  it('rejects template literals and guides towards string concatenation', () => {
    const code = 'const s = `hello ${name}`;';
    try {
      parseProgram(code);
    } catch (err: any) {
      expect(err).toBeInstanceOf(UnsupportedSyntaxError);
      expect(err.message).toContain('Template literals (`${...}`) are not supported');
    }
  });

  it('enforces maximum source code length limit', () => {
    const hugeCode = 'let x = 1;\n'.repeat(50);
    expect(() => parseProgram(hugeCode, { maxSourceLength: 100 })).toThrowError(ResourceLimitError);
  });
});
