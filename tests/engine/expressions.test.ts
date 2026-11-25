import { describe, it, expect } from 'vitest';
import { executeProgram } from '../../src/engine/index.js';

describe('Engine: Expressions, Operators & Precedence', () => {
  it('evaluates arithmetic operators adhering to standard precedence', () => {
    const code = `
      let a = 2 + 3 * 4;
      let b = (2 + 3) * 4;
      let c = 10 % 3;
      let d = 2 ** 3;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.a.value).toBe(14);
    expect(res.environmentSummary.b.value).toBe(20);
    expect(res.environmentSummary.c.value).toBe(1);
    expect(res.environmentSummary.d.value).toBe(8);
  });

  it('evaluates string concatenation and type coercion', () => {
    const code = `
      let s1 = 'Hello ' + 'World';
      let s2 = 'Count: ' + 42;
      let s3 = 10 + ' items';
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.s1.value).toBe('Hello World');
    expect(res.environmentSummary.s2.value).toBe('Count: 42');
    expect(res.environmentSummary.s3.value).toBe('10 items');
  });

  it('evaluates comparison and relational operators', () => {
    const code = `
      let lt = 5 < 10;
      let lte = 10 <= 10;
      let gt = 15 > 20;
      let gte = 20 >= 20;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.lt.value).toBe(true);
    expect(res.environmentSummary.lte.value).toBe(true);
    expect(res.environmentSummary.gt.value).toBe(false);
    expect(res.environmentSummary.gte.value).toBe(true);
  });

  it('evaluates strict equality (=== and !==)', () => {
    const code = `
      let eqSameType = 42 === 42;
      let eqDiffType = 42 === '42';
      let neq = 42 !== '42';
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.eqSameType.value).toBe(true);
    expect(res.environmentSummary.eqDiffType.value).toBe(false);
    expect(res.environmentSummary.neq.value).toBe(true);
  });

  it('evaluates abstract equality (== and !=) with basic type coercion', () => {
    const code = `
      let nullEqUndefined = null == undefined;
      let numEqStr = 42 == '42';
      let boolEqNum = true == 1;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.nullEqUndefined.value).toBe(true);
    expect(res.environmentSummary.numEqStr.value).toBe(true);
    expect(res.environmentSummary.boolEqNum.value).toBe(true);
  });

  it('enforces logical operator short-circuit evaluation', () => {
    const code = `
      let sideEffect = 0;
      function trigger() {
        sideEffect = 1;
        return true;
      }

      let andTest = false && trigger();
      let afterAnd = sideEffect; // trigger should NOT have executed

      let orTest = true || trigger();
      let afterOr = sideEffect; // trigger should NOT have executed
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.andTest.value).toBe(false);
    expect(res.environmentSummary.afterAnd.value).toBe(0);
    expect(res.environmentSummary.orTest.value).toBe(true);
    expect(res.environmentSummary.afterOr.value).toBe(0);
  });

  it('evaluates unary operators (+, -, !, typeof)', () => {
    const code = `
      let pos = + '123';
      let neg = - 5;
      let notTrue = !true;
      let notFalsy = !0;
      let tNum = typeof 42;
      let tStr = typeof 'abc';
      let tBool = typeof false;
      let tUndef = typeof undefined;
      let tUndeclared = typeof nonExistentVar;
      let tNull = typeof null;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.pos.value).toBe(123);
    expect(res.environmentSummary.neg.value).toBe(-5);
    expect(res.environmentSummary.notTrue.value).toBe(false);
    expect(res.environmentSummary.notFalsy.value).toBe(true);
    expect(res.environmentSummary.tNum.value).toBe('number');
    expect(res.environmentSummary.tStr.value).toBe('string');
    expect(res.environmentSummary.tBool.value).toBe('boolean');
    expect(res.environmentSummary.tUndef.value).toBe('undefined');
    expect(res.environmentSummary.tUndeclared.value).toBe('undefined');
    expect(res.environmentSummary.tNull.value).toBe('object');
  });

  it('evaluates prefix and postfix update operators (++ and --)', () => {
    const code = `
      let a = 5;
      let postInc = a++;
      let afterPostInc = a;

      let b = 5;
      let preInc = ++b;
      let afterPreInc = b;

      let c = 5;
      let postDec = c--;
      let preDec = --c;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.postInc.value).toBe(5);
    expect(res.environmentSummary.afterPostInc.value).toBe(6);
    expect(res.environmentSummary.preInc.value).toBe(6);
    expect(res.environmentSummary.afterPreInc.value).toBe(6);
    expect(res.environmentSummary.postDec.value).toBe(5);
    expect(res.environmentSummary.preDec.value).toBe(3);
  });

  it('evaluates conditional ternary operator (? :)', () => {
    const code = `
      let isMember = true;
      let fee = isMember ? 10 : 50;
      let discount = !isMember ? 5 : 0;
    `;
    const res = executeProgram(code);
    expect(res.success).toBe(true);
    expect(res.environmentSummary.fee.value).toBe(10);
    expect(res.environmentSummary.discount.value).toBe(0);
  });
});
