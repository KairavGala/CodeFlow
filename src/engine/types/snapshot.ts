/**
 * CodeFlow — Execution Snapshot Types
 * 
 * Represents an immutable, serializable, point-in-time capture of the entire
 * JavaScript runtime state: call stack, lexical environments, heap memory, and console.
 */

import { SourcePosition } from './ast.js';
import { ExecutionEvent } from './events.js';
import { BindingKind, BindingState, ScopeType } from './environment.js';
import { ConsoleLogEntry } from './options.js';
import { SerializableError } from './error.js';

export interface StackFrameSnapshot {
  frameId: string;
  functionName: string;
  callLocation: SourcePosition | null;
  environmentId: string;
}

export interface BindingSnapshot {
  kind: BindingKind;
  state: BindingState;
  value: any;
  isConstant: boolean;
}

export interface EnvironmentSnapshotRecord {
  id: string;
  name: string;
  type: ScopeType;
  parentId: string | null;
  bindings: Record<string, BindingSnapshot>;
}

export interface HeapEntitySnapshot {
  id: string;
  type: 'object' | 'array';
  properties: Record<string, any>;
  elements?: any[];
}

export type ExecutionStatus = 'running' | 'completed' | 'error';

export interface ExecutionSnapshot {
  /** Step index matching the associated event */
  stepIndex: number;
  /** Event that triggered this snapshot */
  event: ExecutionEvent;
  /** Current source code line/column being executed */
  location: SourcePosition | null;
  /** Currently active lexical environment ID */
  activeEnvironmentId: string;
  /** Active call stack frames (top of stack is last element) */
  callStack: StackFrameSnapshot[];
  /** Map of all active and lexical parent environments */
  environments: Record<string, EnvironmentSnapshotRecord>;
  /** Map of all allocated simulated heap objects and arrays */
  heap: Record<string, HeapEntitySnapshot>;
  /** Console output accumulated up to this point in time */
  consoleOutput: ConsoleLogEntry[];
  /** Overall execution status at this step */
  status: ExecutionStatus;
  /** Optional error details if this step terminated execution */
  error?: SerializableError;
}
