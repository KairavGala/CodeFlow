/**
 * CodeFlow — Lexical Environment Subsystem
 * 
 * Implements ECMAScript-compliant lexical scoping, lexical parent chains,
 * Temporal Dead Zone (TDZ) enforcement, const immutability, and var hoisting.
 */

import { Binding, BindingKind, ScopeType } from '../types/environment.js';
import { RuntimeValue, V_UNDEFINED } from '../types/values.js';
import { ParserError, RuntimeReferenceError, RuntimeTypeError } from '../errors/InterpreterError.js';

let envCounter = 0;

export function resetEnvironmentCounter(): void {
  envCounter = 0;
}

export class Environment {
  public readonly id: string;
  public readonly name: string;
  public readonly type: ScopeType;
  public readonly parent: Environment | null;
  public version: number = 0;
  private bindings: Map<string, Binding> = new Map();

  constructor(name: string, type: ScopeType, parent: Environment | null = null) {
    this.id = `env-${envCounter++}`;
    this.name = name;
    this.type = type;
    this.parent = parent;
  }

  /**
   * Returns the nearest enclosing function or global environment (for var hoisting).
   */
  public getFunctionOrGlobalScope(): Environment {
    let current: Environment = this;
    while (current.type === 'block' && current.parent) {
      current = current.parent;
    }
    return current;
  }

  /**
   * Declares a lexical variable (let / const) in the current environment.
   * Starts in the Temporal Dead Zone (uninitialized).
   */
  public declareLexical(name: string, kind: 'let' | 'const'): void {
    if (this.bindings.has(name)) {
      throw new ParserError(`Identifier '${name}' has already been declared.`);
    }

    this.version++;
    this.bindings.set(name, {
      name,
      kind,
      state: 'uninitialized',
      value: V_UNDEFINED,
      isConstant: kind === 'const'
    });
  }

  /**
   * Initializes a declared variable (transitions it out of TDZ).
   */
  public initialize(name: string, value: RuntimeValue): void {
    const binding = this.bindings.get(name);
    if (!binding) {
      // If not in current, check if it's hoisted var in function/global scope
      const funcScope = this.getFunctionOrGlobalScope();
      const funcBinding = funcScope.bindings.get(name);
      if (funcBinding) {
        funcScope.version++;
        funcBinding.value = value;
        funcBinding.state = 'initialized';
        return;
      }
      throw new RuntimeReferenceError(`Cannot initialize undeclared identifier '${name}'.`);
    }

    this.version++;
    binding.state = 'initialized';
    binding.value = value;
  }

  /**
   * Hoists a `var` declaration into the nearest function or global environment.
   * Initialized immediately to undefined.
   */
  public hoistVar(name: string): void {
    const targetScope = this.getFunctionOrGlobalScope();
    const existing = targetScope.bindings.get(name);

    if (existing) {
      if (existing.kind !== 'var') {
        throw new ParserError(`Identifier '${name}' has already been declared.`);
      }
      // If already a var, re-declaration in same function/global is allowed in JS
      return;
    }

    targetScope.version++;
    targetScope.bindings.set(name, {
      name,
      kind: 'var',
      state: 'initialized',
      value: V_UNDEFINED,
      isConstant: false
    });
  }

  /**
   * Hoists a function declaration into the nearest function or global scope.
   */
  public hoistFunction(name: string, funcValue: RuntimeValue): void {
    const targetScope = this.getFunctionOrGlobalScope();
    targetScope.version++;
    targetScope.bindings.set(name, {
      name,
      kind: 'var',
      state: 'initialized',
      value: funcValue,
      isConstant: false
    });
  }

  /**
   * Resolves a variable by traversing up the lexical parent chain.
   * Throws ReferenceError if variable is in TDZ or undeclared.
   */
  public get(name: string): RuntimeValue {
    if (this.bindings.has(name)) {
      const binding = this.bindings.get(name)!;
      if (binding.state === 'uninitialized') {
        throw new RuntimeReferenceError(`Cannot access '${name}' before initialization`);
      }
      return binding.value;
    }

    if (this.parent !== null) {
      return this.parent.get(name);
    }

    throw new RuntimeReferenceError(`${name} is not defined`);
  }

  /**
   * Assigns a new value to an existing variable in the scope chain.
   * Throws TypeError if constant, or ReferenceError if in TDZ / undeclared.
   */
  public set(name: string, value: RuntimeValue): void {
    if (this.bindings.has(name)) {
      const binding = this.bindings.get(name)!;
      if (binding.state === 'uninitialized') {
        throw new RuntimeReferenceError(`Cannot access '${name}' before initialization`);
      }
      if (binding.isConstant) {
        throw new RuntimeTypeError(`Assignment to constant variable.`);
      }
      this.version++;
      binding.value = value;
      return;
    }

    if (this.parent !== null) {
      this.parent.set(name, value);
      return;
    }

    throw new RuntimeReferenceError(`${name} is not defined`);
  }

  /**
   * Checks if variable exists anywhere in the scope chain.
   */
  public has(name: string): boolean {
    if (this.bindings.has(name)) {
      return true;
    }
    return this.parent ? this.parent.has(name) : false;
  }

  /**
   * Directly set or override a binding (useful for standard globals like undefined, console).
   */
  public defineGlobal(name: string, value: RuntimeValue, isConstant = false): void {
    this.version++;
    this.bindings.set(name, {
      name,
      kind: isConstant ? 'const' : 'let',
      state: 'initialized',
      value,
      isConstant
    });
  }

  /**
   * Produces a clean serializable summary of all bindings in this environment.
   */
  public toSummary(): Record<string, any> {
    const summary: Record<string, any> = {};
    for (const [name, binding] of this.bindings.entries()) {
      summary[name] = {
        kind: binding.kind,
        state: binding.state,
        value: this.serializeValue(binding.value)
      };
    }
    return summary;
  }

  private serializeValue(val: RuntimeValue): any {
    switch (val.type) {
      case 'number':
      case 'string':
      case 'boolean':
        return val.value;
      case 'null':
        return null;
      case 'undefined':
        return undefined;
      case 'reference':
        return `[Reference: ${val.heapId}]`;
      case 'function':
        return `[Function: ${val.name || '(anonymous)'}]`;
      case 'native_function':
        return `[NativeFunction: ${val.name}]`;
    }
  }
}
