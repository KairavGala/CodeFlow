/**
 * CodeFlow — Execution Options, Resource Limits & Structured Results
 */

import { RuntimeValue } from './values.js';
import { SerializableError } from './error.js';
import { EnvironmentSnapshotEntry } from './environment.js';
import { HeapSnapshotEntry } from './heap.js';
import { ExecutionEvent } from './events.js';
import { ExecutionSnapshot } from './snapshot.js';

export interface ResourceLimits {
  /** Maximum character length of input source code (default: 50,000) */
  maxSourceLength: number;
  /** Maximum number of executed AST instructions/steps (default: 10,000) */
  maxInstructions: number;
  /** Maximum call stack depth (default: 50) */
  maxCallStackDepth: number;
  /** Maximum number of allocated objects/arrays on the simulated heap (default: 1,000) */
  maxHeapObjects: number;
  /** Maximum array length permitted (default: 1,000) */
  maxArrayLength: number;
  /** Maximum object property count permitted (default: 500) */
  maxObjectProperties: number;
  /** Maximum total console log entries captured (default: 500) */
  maxConsoleLogs: number;
  /** Maximum total console output length in characters (default: 50,000) */
  maxConsoleOutputLength: number;
  /** Maximum total execution events recorded (default: 10,000) */
  maxEvents: number;
  /** Maximum total snapshots recorded (default: 5,000) */
  maxSnapshots: number;
  /** Maximum execution duration in milliseconds (default: 3,000) */
  maxExecutionDurationMs: number;
}

export const DEFAULT_RESOURCE_LIMITS: ResourceLimits = {
  maxSourceLength: 50000,
  maxInstructions: 10000,
  maxCallStackDepth: 50,
  maxHeapObjects: 1000,
  maxArrayLength: 1000,
  maxObjectProperties: 500,
  maxConsoleLogs: 500,
  maxConsoleOutputLength: 50000,
  maxEvents: 10000,
  maxSnapshots: 5000,
  maxExecutionDurationMs: 3000
};

export interface InterpreterOptions {
  limits?: Partial<ResourceLimits>;
  initialGlobalBindings?: Record<string, RuntimeValue>;
  /** Whether to record execution events and step snapshots (default: false for raw, true for recorded) */
  recording?: boolean;
}

export interface ConsoleLogEntry {
  step: number;
  args: any[]; // Formatted serializable representations
  raw: string;
  timestamp: number;
}

export interface ExecutionResult {
  success: boolean;
  /** Value of the last evaluated expression statement (or undefined) */
  result: any;
  /** Captured console.log output */
  stdout: ConsoleLogEntry[];
  /** Total interpreted AST instruction count */
  instructionCount: number;
  /** Serialized error if execution terminated abruptly */
  error?: SerializableError;
  /** Final snapshot of the global environment */
  environmentSummary: Record<string, any>;
  /** Final snapshot of heap objects */
  heapSummary: Record<string, any>;
  /** Recorded chronological timeline of events (present when recording enabled) */
  timeline?: ExecutionEvent[];
  /** Recorded step-by-step snapshots (present when recording enabled) */
  snapshots?: ExecutionSnapshot[];
}
