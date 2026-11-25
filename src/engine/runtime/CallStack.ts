/**
 * CodeFlow — Call Stack Subsystem
 * 
 * Manages active function execution frames.
 * Enforces maximum recursion limits to prevent stack overflow crashes.
 */

import { SourcePosition } from '../types/ast.js';
import { ResourceLimitError } from '../errors/InterpreterError.js';

export interface StackFrame {
  functionName: string;
  environmentId: string;
  callLocation: SourcePosition | null;
}

export class CallStack {
  private frames: StackFrame[] = [];
  private readonly maxDepth: number;

  constructor(maxDepth = 50) {
    this.maxDepth = maxDepth;
  }

  public push(functionName: string, environmentId: string, callLocation: SourcePosition | null): void {
    if (this.frames.length >= this.maxDepth) {
      throw new ResourceLimitError(
        'maxCallStackDepth',
        this.maxDepth,
        `Maximum call stack depth of ${this.maxDepth} exceeded (potential infinite recursion).`,
        callLocation
      );
    }

    this.frames.push({
      functionName,
      environmentId,
      callLocation
    });
  }

  public pop(): StackFrame | undefined {
    return this.frames.pop();
  }

  public current(): StackFrame | undefined {
    return this.frames[this.frames.length - 1];
  }

  public depth(): number {
    return this.frames.length;
  }

  public toTrace(): string[] {
    return this.frames.map(f => {
      const loc = f.callLocation ? ` (${f.callLocation.line}:${f.callLocation.column})` : '';
      return `at ${f.functionName}${loc}`;
    });
  }

  public reset(): void {
    this.frames = [];
  }
}
