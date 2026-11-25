/**
 * CodeFlow — Deterministic JavaScript Execution Engine & Recorder (M2 & M3)
 * 
 * Public API Entry Point.
 */

import { Interpreter } from './interpreter/Interpreter.js';
import { InterpreterOptions, ExecutionResult } from './types/options.js';
import { ExecutionSession } from './session/ExecutionSession.js';
import { WorkerBridge } from './worker/WorkerBridge.js';

// --- Subsystem Classes ---
export { Interpreter } from './interpreter/Interpreter.js';
export { ExecutionEventRecorder } from './recorder/ExecutionEventRecorder.js';
export { PlaybackController } from './playback/PlaybackController.js';
export { ExecutionSession } from './session/ExecutionSession.js';
export { WorkerBridge } from './worker/WorkerBridge.js';
export type { WorkerLike, WorkerBridgeOptions } from './worker/WorkerBridge.js';
export { Heap } from './memory/Heap.js';
export { Environment } from './environment/Environment.js';

// --- Parser & AST ---
export { parseProgram } from './parser/parse.js';
export type { ParseResult } from './parser/parse.js';
export { validateAst } from './parser/validator.js';

// --- Errors ---
export {
  InterpreterError,
  ParserError,
  UnsupportedSyntaxError,
  RuntimeReferenceError,
  RuntimeTypeError,
  RuntimeRangeError,
  ResourceLimitError
} from './errors/InterpreterError.js';

// --- Runtime Values ---
export type {
  RuntimeValue,
  PrimitiveValue,
  NumberValue,
  StringValue,
  BooleanValue,
  NullValue,
  UndefinedValue,
  ReferenceValue,
  FunctionValue
} from './types/values.js';

// --- Options & Configuration ---
export { DEFAULT_RESOURCE_LIMITS } from './types/options.js';
export type {
  ExecutionResult,
  InterpreterOptions,
  ResourceLimits,
  ConsoleLogEntry
} from './types/options.js';

// --- Event Taxonomy & Snapshots ---
export type {
  ExecutionEvent,
  ExecutionEventType
} from './types/events.js';

export type {
  ExecutionSnapshot,
  ExecutionStatus,
  StackFrameSnapshot,
  BindingSnapshot,
  EnvironmentSnapshotRecord,
  HeapEntitySnapshot
} from './types/snapshot.js';

// --- Playback Contracts ---
export type {
  PlaybackState,
  PlaybackStatus,
  PlaybackOptions,
  PlaybackListener
} from './types/playback.js';

// --- Worker Protocol ---
export type {
  WorkerRequest,
  WorkerResponse,
  WorkerExecutePayload
} from './types/worker.js';

// --- High-Level Entry Points ---

/**
 * Creates a new isolated interpreter instance with optional custom resource limits.
 */
export function createInterpreter(options?: InterpreterOptions): Interpreter {
  return new Interpreter(options);
}

/**
 * Parses and executes JavaScript source code deterministically in a fresh engine context
 * (without recording overhead unless options.recording is explicitly true).
 */
export function executeProgram(
  source: string,
  options?: InterpreterOptions
): ExecutionResult {
  const interpreter = new Interpreter(options);
  return interpreter.execute(source);
}

/**
 * Parses and executes JavaScript source code with full timeline event recording
 * and immutable runtime state snapshots enabled.
 */
export function executeRecorded(
  source: string,
  options?: InterpreterOptions
): ExecutionResult {
  const interpreter = new Interpreter({
    ...options,
    recording: true
  });
  return interpreter.execute(source);
}

/**
 * Executes source code with recording and encapsulates the result, timeline,
 * snapshots, and PlaybackController into an interactive ExecutionSession.
 */
export function createExecutionSession(
  source: string,
  options?: InterpreterOptions
): ExecutionSession {
  const result = executeRecorded(source, options);
  return new ExecutionSession(source, result);
}

/**
 * Executes source code inside an isolated Web Worker and returns an interactive
 * ExecutionSession upon completion.
 */
export async function createExecutionSessionAsync(
  source: string,
  options?: InterpreterOptions,
  bridge?: WorkerBridge
): Promise<ExecutionSession> {
  const activeBridge = bridge ?? new WorkerBridge();
  try {
    const result = await activeBridge.execute(source, {
      ...options,
      recording: true
    });
    return new ExecutionSession(source, result);
  } finally {
    if (!bridge) {
      activeBridge.dispose();
    }
  }
}
