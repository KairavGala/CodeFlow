/**
 * CodeFlow — Runtime Value System
 * 
 * Strict explicit internal representation of all interpreted JavaScript values.
 * Distinguishes primitives from heap references and functional closures.
 */

export type PrimitiveValueType = 'number' | 'string' | 'boolean' | 'null' | 'undefined';

export interface NumberValue {
  type: 'number';
  value: number;
}

export interface StringValue {
  type: 'string';
  value: string;
}

export interface BooleanValue {
  type: 'boolean';
  value: boolean;
}

export interface NullValue {
  type: 'null';
  value: null;
}

export interface UndefinedValue {
  type: 'undefined';
  value: undefined;
}

export interface ReferenceValue {
  type: 'reference';
  heapId: string;
}

export interface FunctionValue {
  type: 'function';
  name: string | null;
  params: string[];
  body: any; // BlockStatement AST node
  closureEnvId: string;
}

export interface NativeFunctionValue {
  type: 'native_function';
  name: string;
  call: (args: RuntimeValue[], context: any) => RuntimeValue;
}

export type PrimitiveValue =
  | NumberValue
  | StringValue
  | BooleanValue
  | NullValue
  | UndefinedValue;

export type RuntimeValue =
  | PrimitiveValue
  | ReferenceValue
  | FunctionValue
  | NativeFunctionValue;

// Execution control signals (internal to evaluator, not user-accessible values)
export interface ReturnSignal {
  type: 'signal_return';
  value: RuntimeValue;
}

export interface BreakSignal {
  type: 'signal_break';
}

export interface ContinueSignal {
  type: 'signal_continue';
}

export type ControlSignal = ReturnSignal | BreakSignal | ContinueSignal;

export type EvaluationResult = RuntimeValue | ControlSignal;

// Factory functions
export const V_UNDEFINED: UndefinedValue = Object.freeze({ type: 'undefined', value: undefined });
export const V_NULL: NullValue = Object.freeze({ type: 'null', value: null });
export const V_TRUE: BooleanValue = Object.freeze({ type: 'boolean', value: true });
export const V_FALSE: BooleanValue = Object.freeze({ type: 'boolean', value: false });

export function createNumber(value: number): NumberValue {
  return { type: 'number', value };
}

export function createString(value: string): StringValue {
  return { type: 'string', value };
}

export function createBoolean(value: boolean): BooleanValue {
  return value ? V_TRUE : V_FALSE;
}

export function createReference(heapId: string): ReferenceValue {
  return { type: 'reference', heapId };
}

export function isControlSignal(res: any): res is ControlSignal {
  return res && (res.type === 'signal_return' || res.type === 'signal_break' || res.type === 'signal_continue');
}

export function isTruthy(val: RuntimeValue): boolean {
  switch (val.type) {
    case 'boolean':
      return val.value;
    case 'number':
      return val.value !== 0 && !Number.isNaN(val.value);
    case 'string':
      return val.value.length > 0;
    case 'null':
    case 'undefined':
      return false;
    case 'reference':
    case 'function':
    case 'native_function':
      return true;
  }
}

export function typeOfValue(val: RuntimeValue): string {
  switch (val.type) {
    case 'number':
      return 'number';
    case 'string':
      return 'string';
    case 'boolean':
      return 'boolean';
    case 'undefined':
      return 'undefined';
    case 'null':
      return 'object'; // JS typeof null === 'object'
    case 'reference':
      return 'object';
    case 'function':
    case 'native_function':
      return 'function';
  }
}
