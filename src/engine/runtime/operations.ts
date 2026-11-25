/**
 * CodeFlow — Expression & Operator Evaluation Engine
 * 
 * Implements JavaScript operator semantics, basic type coercion,
 * strict and abstract equality, truthiness, and arithmetic/comparison rules.
 */

import {
  createBoolean,
  createNumber,
  createString,
  isTruthy,
  RuntimeValue,
  typeOfValue,
  V_FALSE,
  V_TRUE
} from '../types/values.js';
import { RuntimeTypeError } from '../errors/InterpreterError.js';
import { Heap } from '../memory/Heap.js';

export function toNumber(val: RuntimeValue): number {
  switch (val.type) {
    case 'number':
      return val.value;
    case 'boolean':
      return val.value ? 1 : 0;
    case 'null':
      return 0;
    case 'undefined':
      return NaN;
    case 'string': {
      const trimmed = val.value.trim();
      if (trimmed === '') return 0;
      return Number(trimmed);
    }
    case 'reference':
    case 'function':
    case 'native_function':
      return NaN;
  }
}

export function toString(val: RuntimeValue, heap?: Heap): string {
  switch (val.type) {
    case 'string':
      return val.value;
    case 'number':
      return String(val.value);
    case 'boolean':
      return String(val.value);
    case 'null':
      return 'null';
    case 'undefined':
      return 'undefined';
    case 'function':
      return `function ${val.name || ''}() { [code] }`;
    case 'native_function':
      return `function ${val.name}() { [native code] }`;
    case 'reference': {
      if (heap) {
        try {
          const entity = heap.getEntity(val.heapId);
          if (entity.type === 'array') {
            return entity.elements.map(el => toString(el, heap)).join(',');
          }
          return '[object Object]';
        } catch {
          return '[object Object]';
        }
      }
      return '[object Object]';
    }
  }
}

export function evaluateStrictEquality(left: RuntimeValue, right: RuntimeValue): boolean {
  if (left.type !== right.type) {
    return false;
  }

  switch (left.type) {
    case 'number':
      return (left as any).value === (right as any).value;
    case 'string':
      return (left as any).value === (right as any).value;
    case 'boolean':
      return (left as any).value === (right as any).value;
    case 'null':
      return true;
    case 'undefined':
      return true;
    case 'reference':
      // Two references are strictly equal if and only if they point to the exact same heap ID
      return (left as any).heapId === (right as any).heapId;
    case 'function':
    case 'native_function':
      return left === right;
  }
}

export function evaluateAbstractEquality(left: RuntimeValue, right: RuntimeValue): boolean {
  if (left.type === right.type) {
    return evaluateStrictEquality(left, right);
  }

  // null == undefined -> true
  if (
    (left.type === 'null' && right.type === 'undefined') ||
    (left.type === 'undefined' && right.type === 'null')
  ) {
    return true;
  }

  // number == string -> number == toNumber(string)
  if (left.type === 'number' && right.type === 'string') {
    return left.value === toNumber(right);
  }
  if (left.type === 'string' && right.type === 'number') {
    return toNumber(left) === right.value;
  }

  // boolean == any -> toNumber(boolean) == any
  if (left.type === 'boolean') {
    return evaluateAbstractEquality(createNumber(toNumber(left)), right);
  }
  if (right.type === 'boolean') {
    return evaluateAbstractEquality(left, createNumber(toNumber(right)));
  }

  return false;
}

export function evaluateBinary(
  operator: string,
  left: RuntimeValue,
  right: RuntimeValue,
  heap?: Heap
): RuntimeValue {
  switch (operator) {
    case '+': {
      // If either operand is a string, perform string concatenation
      if (left.type === 'string' || right.type === 'string') {
        return createString(toString(left, heap) + toString(right, heap));
      }
      const numL = toNumber(left);
      const numR = toNumber(right);
      return createNumber(numL + numR);
    }
    case '-':
      return createNumber(toNumber(left) - toNumber(right));
    case '*':
      return createNumber(toNumber(left) * toNumber(right));
    case '/':
      return createNumber(toNumber(left) / toNumber(right));
    case '%':
      return createNumber(toNumber(left) % toNumber(right));
    case '**':
      return createNumber(Math.pow(toNumber(left), toNumber(right)));

    // Relational comparisons
    case '<':
      if (left.type === 'string' && right.type === 'string') {
        return createBoolean(left.value < right.value);
      }
      return createBoolean(toNumber(left) < toNumber(right));
    case '<=':
      if (left.type === 'string' && right.type === 'string') {
        return createBoolean(left.value <= right.value);
      }
      return createBoolean(toNumber(left) <= toNumber(right));
    case '>':
      if (left.type === 'string' && right.type === 'string') {
        return createBoolean(left.value > right.value);
      }
      return createBoolean(toNumber(left) > toNumber(right));
    case '>=':
      if (left.type === 'string' && right.type === 'string') {
        return createBoolean(left.value >= right.value);
      }
      return createBoolean(toNumber(left) >= toNumber(right));

    // Equality
    case '===':
      return createBoolean(evaluateStrictEquality(left, right));
    case '!==':
      return createBoolean(!evaluateStrictEquality(left, right));
    case '==':
      return createBoolean(evaluateAbstractEquality(left, right));
    case '!=':
      return createBoolean(!evaluateAbstractEquality(left, right));

    default:
      throw new RuntimeTypeError(`Unsupported binary operator "${operator}".`);
  }
}

export function evaluateUnary(
  operator: string,
  arg: RuntimeValue
): RuntimeValue {
  switch (operator) {
    case '+':
      return createNumber(toNumber(arg));
    case '-':
      return createNumber(-toNumber(arg));
    case '!':
      return isTruthy(arg) ? V_FALSE : V_TRUE;
    case 'typeof':
      return createString(typeOfValue(arg));
    default:
      throw new RuntimeTypeError(`Unsupported unary operator "${operator}".`);
  }
}
