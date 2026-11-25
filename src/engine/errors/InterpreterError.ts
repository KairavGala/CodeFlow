/**
 * CodeFlow — Interpreter Error Hierarchy
 * 
 * Provides structured, user-friendly, educational errors with exact
 * source locations and categories. Never corrupts interpreter state.
 */

import { SourcePosition } from '../types/ast.js';
import { ErrorCategory, SerializableError } from '../types/error.js';

export interface ErrorOptions {
  category: ErrorCategory;
  message: string;
  location?: SourcePosition | null;
  range?: [number, number] | null;
}

export class InterpreterError extends Error {
  public readonly category: ErrorCategory;
  public readonly location: SourcePosition | null;
  public readonly range: [number, number] | null;

  constructor(name: string, options: ErrorOptions) {
    super(options.message);
    this.name = name;
    this.category = options.category;
    this.location = options.location ?? null;
    this.range = options.range ?? null;
  }

  public toSerializable(): SerializableError {
    return {
      name: this.name,
      category: this.category,
      message: this.message,
      location: this.location,
      range: this.range
    };
  }
}

export class ParserError extends InterpreterError {
  constructor(message: string, location?: SourcePosition | null, range?: [number, number] | null) {
    super('SyntaxError', {
      category: 'SYNTAX',
      message,
      location,
      range
    });
  }
}

export class UnsupportedSyntaxError extends InterpreterError {
  public readonly nodeType: string;

  constructor(nodeType: string, message: string, location?: SourcePosition | null, range?: [number, number] | null) {
    super('UnsupportedSyntaxError', {
      category: 'UNSUPPORTED',
      message: `Unsupported JavaScript syntax: ${message}`,
      location,
      range
    });
    this.nodeType = nodeType;
  }
}

export class RuntimeReferenceError extends InterpreterError {
  constructor(message: string, location?: SourcePosition | null, range?: [number, number] | null) {
    super('ReferenceError', {
      category: 'RUNTIME_REFERENCE',
      message,
      location,
      range
    });
  }
}

export class RuntimeTypeError extends InterpreterError {
  constructor(message: string, location?: SourcePosition | null, range?: [number, number] | null) {
    super('TypeError', {
      category: 'RUNTIME_TYPE',
      message,
      location,
      range
    });
  }
}

export class RuntimeRangeError extends InterpreterError {
  constructor(message: string, location?: SourcePosition | null, range?: [number, number] | null) {
    super('RangeError', {
      category: 'RUNTIME_RANGE',
      message,
      location,
      range
    });
  }
}

export class ResourceLimitError extends InterpreterError {
  public readonly limitKey: string;
  public readonly limitValue: number;

  constructor(limitKey: string, limitValue: number, message: string, location?: SourcePosition | null) {
    super('ResourceLimitError', {
      category: 'RESOURCE_LIMIT',
      message: `Execution resource limit exceeded: ${message} (Limit: ${limitValue})`,
      location
    });
    this.limitKey = limitKey;
    this.limitValue = limitValue;
  }
}
