/**
 * CodeFlow — Execution Event Types
 * 
 * Defines all observable step-by-step runtime events emitted during
 * AST interpretation. Captures meaningful educational state changes.
 */

import { SourcePosition } from './ast.js';

export type ExecutionEventType =
  | 'program_start'
  | 'program_complete'
  | 'variable_declare'
  | 'variable_init'
  | 'variable_reassign'
  | 'expression_evaluate'
  | 'condition_evaluate'
  | 'branch_enter'
  | 'loop_iteration'
  | 'function_call'
  | 'function_return'
  | 'scope_enter'
  | 'scope_exit'
  | 'heap_allocate'
  | 'property_change'
  | 'element_change'
  | 'console_output'
  | 'runtime_error';

export interface ExecutionEvent {
  /** Unique sequential identifier (e.g., "evt-0", "evt-1") */
  id: string;
  /** Zero-based chronological event index */
  index: number;
  /** Semantic type of the event */
  type: ExecutionEventType;
  /** Exact source position in code */
  location: SourcePosition | null;
  /** Identifier of the enclosing lexical environment */
  environmentId: string | null;
  /** Identifier of the active call stack frame */
  callFrameId: string | null;
  /** Target variable name (for declaration, initialization, reassignment) */
  variable?: string;
  /** Target heap object ID (for allocation, property, element change) */
  heapId?: string;
  /** Property key or array index */
  key?: string | number;
  /** Previous value before mutation (for delta tracking) */
  oldValue?: any;
  /** New value or evaluated result */
  value?: any;
  /** Human-readable educational description */
  description: string;
  /** Epoch timestamp in milliseconds */
  timestamp: number;
}
