/**
 * CodeFlow — AI Execution Context Adapter (M5)
 * 
 * Transforms deterministic runtime telemetry (ExecutionSession, ExecutionSnapshot,
 * timeline events, environment bindings, heap objects, and error records) into a
 * strictly bounded, typed ExecutionContextPayload for pedagogical AI analysis.
 */

import {
  ConsoleLogEntry,
  EnvironmentSnapshotRecord,
  ExecutionEvent,
  ExecutionResult,
  ExecutionSession,
  ExecutionSnapshot,
  HeapEntitySnapshot,
  StackFrameSnapshot
} from '../engine/index.js';
import { SerializableError } from '../engine/types/error.js';
import {
  AiExplainRequest,
  ExecutionContextPayload
} from '../../server/schemas/ai.js';

export type QuestionType =
  | 'step'
  | 'branch'
  | 'variable'
  | 'function'
  | 'error'
  | 'summary'
  | 'custom';

export interface AdapterInput {
  sourceCode: string;
  session?: ExecutionSession | null;
  currentStep?: number;
  totalSteps?: number;
  currentSnapshot?: ExecutionSnapshot | null;
  currentEvent?: ExecutionEvent | null;
  activeLine?: number | null;
  activeColumn?: number | null;
  error?: SerializableError | null;
}

/**
 * Safely stringifies and bounds arbitrary runtime values for prompt inclusion.
 */
function sanitizeValue(val: any, depth = 0): any {
  if (depth > 2) return '[Object]';
  if (val === null) return null;
  if (val === undefined) return undefined;
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    return val.length > 100 ? `${val.slice(0, 100)}…` : val;
  }
  if (Array.isArray(val)) {
    return val.slice(0, 10).map(v => sanitizeValue(v, depth + 1));
  }
  if (typeof val === 'object') {
    const safeObj: Record<string, any> = {};
    const keys = Object.keys(val).slice(0, 10);
    for (const k of keys) {
      safeObj[k] = sanitizeValue(val[k], depth + 1);
    }
    return safeObj;
  }
  return String(val);
}

/**
 * Extracts and bounds variable bindings across all visible lexical scopes.
 */
function extractVisibleVariables(snapshot?: ExecutionSnapshot | null): Record<string, {
  kind: string;
  state: string;
  value: any;
  scopeName: string;
}> {
  if (!snapshot || !snapshot.environments) {
    return {};
  }

  const result: Record<string, {
    kind: string;
    state: string;
    value: any;
    scopeName: string;
  }> = {};

  // Walk from active environment up through parent scopes
  let currentEnvId: string | null = snapshot.activeEnvironmentId;
  const visited = new Set<string>();

  while (currentEnvId && !visited.has(currentEnvId)) {
    visited.add(currentEnvId);
    const envRecord: EnvironmentSnapshotRecord | undefined = snapshot.environments[currentEnvId];
    if (!envRecord) break;

    if (envRecord.bindings) {
      for (const [name, binding] of Object.entries(envRecord.bindings)) {
        if (!(name in result)) {
          result[name] = {
            kind: binding.kind,
            state: binding.state,
            value: sanitizeValue(binding.value),
            scopeName: envRecord.name || envRecord.type
          };
        }
      }
    }

    currentEnvId = envRecord.parentId;
  }

  // Also include any other captured environments if not already present
  for (const [id, envRecord] of Object.entries(snapshot.environments)) {
    if (!visited.has(id) && envRecord.bindings) {
      for (const [name, binding] of Object.entries(envRecord.bindings)) {
        if (!(name in result)) {
          result[name] = {
            kind: binding.kind,
            state: binding.state,
            value: sanitizeValue(binding.value),
            scopeName: envRecord.name || envRecord.type
          };
        }
      }
    }
  }

  return result;
}

/**
 * Extracts and bounds heap entities from the snapshot.
 */
function extractHeapEntities(snapshot?: ExecutionSnapshot | null): Record<string, {
  id: string;
  type: string;
  properties?: Record<string, any>;
  elements?: any[];
}> {
  if (!snapshot || !snapshot.heap) {
    return {};
  }

  const result: Record<string, any> = {};
  const entries = Object.entries(snapshot.heap).slice(0, 20); // Max 20 heap objects

  for (const [id, entity] of entries) {
    result[id] = {
      id: entity.id,
      type: entity.type,
      properties: entity.properties ? sanitizeValue(entity.properties) : undefined,
      elements: entity.elements ? sanitizeValue(entity.elements) : undefined
    };
  }

  return result;
}

/**
 * Extracts and bounds call stack frames.
 */
function extractCallStack(snapshot?: ExecutionSnapshot | null): Array<{
  functionName: string;
  frameId: string;
  line?: number | null;
}> {
  if (!snapshot || !snapshot.callStack) {
    return [];
  }

  return snapshot.callStack.slice(-20).map(frame => ({
    functionName: frame.functionName || '(anonymous)',
    frameId: frame.frameId,
    line: frame.callLocation?.line ?? null
  }));
}

/**
 * Extracts and bounds console messages.
 */
function extractConsoleOutput(
  snapshot?: ExecutionSnapshot | null,
  session?: ExecutionSession | null
): string[] {
  const logs: ConsoleLogEntry[] = snapshot?.consoleOutput || session?.result?.stdout || [];
  return logs.slice(-20).map((entry: ConsoleLogEntry) => {
    if (entry && typeof entry.raw === 'string') return entry.raw;
    if (entry && Array.isArray(entry.args)) return entry.args.map(a => String(a)).join(' ');
    return String(entry);
  });
}

/**
 * Extracts error details from available sources.
 */
function extractErrorDetails(
  inputError?: SerializableError | null,
  snapshot?: ExecutionSnapshot | null,
  session?: ExecutionSession | null
): { name: string; category: string; message: string; line?: number | null } | null {
  const err = inputError || snapshot?.error || session?.result?.error;
  if (!err) return null;

  return {
    name: err.name || 'Error',
    category: err.category || 'RuntimeError',
    message: err.message || 'An error occurred during execution.',
    line: err.location?.line ?? null
  };
}

/**
 * Builds a strictly bounded, typed ExecutionContextPayload from the current runtime state.
 */
export function buildExecutionContext(input: AdapterInput): ExecutionContextPayload {
  const {
    sourceCode,
    session,
    currentStep = 0,
    totalSteps = session?.totalSteps ?? 0,
    currentSnapshot = session?.getSnapshot(currentStep) ?? null,
    currentEvent = session?.getEvent(currentStep) ?? null,
    activeLine = currentEvent?.location?.line ?? currentSnapshot?.location?.line ?? null,
    activeColumn = currentEvent?.location?.column ?? currentSnapshot?.location?.column ?? null,
    error = null
  } = input;

  // Extract previous events (up to 3)
  const previousEvents: Array<{ type: string; description: string; step: number }> = [];
  if (session?.timeline && currentStep > 0) {
    const start = Math.max(0, currentStep - 3);
    for (let i = start; i < currentStep; i++) {
      const evt = session.timeline[i];
      if (evt) {
        previousEvents.push({
          type: evt.type,
          description: evt.description,
          step: evt.index ?? i
        });
      }
    }
  }

  // Extract next events (up to 2)
  const nextEvents: Array<{ type: string; description: string; step: number }> = [];
  if (session?.timeline && currentStep < session.timeline.length - 1) {
    const end = Math.min(session.timeline.length - 1, currentStep + 2);
    for (let i = currentStep + 1; i <= end; i++) {
      const evt = session.timeline[i];
      if (evt) {
        nextEvents.push({
          type: evt.type,
          description: evt.description,
          step: evt.index ?? i
        });
      }
    }
  }

  // Current event formatted
  const formattedCurrentEvent = currentEvent
    ? {
        type: currentEvent.type,
        description: currentEvent.description,
        location: currentEvent.location
          ? { line: currentEvent.location.line, column: currentEvent.location.column }
          : null,
        variable: currentEvent.variable,
        value: sanitizeValue(currentEvent.value),
        oldValue: sanitizeValue(currentEvent.oldValue),
        heapId: currentEvent.heapId,
        key: currentEvent.key
      }
    : null;

  return {
    sourceCode: sourceCode.slice(0, 50000),
    currentStep: Math.max(0, currentStep),
    totalSteps: Math.max(0, totalSteps),
    currentEvent: formattedCurrentEvent,
    activeLine: activeLine ?? null,
    activeColumn: activeColumn ?? null,
    previousEvents,
    nextEvents,
    variables: extractVisibleVariables(currentSnapshot),
    callStack: extractCallStack(currentSnapshot),
    heapEntities: extractHeapEntities(currentSnapshot),
    consoleOutput: extractConsoleOutput(currentSnapshot, session),
    error: extractErrorDetails(error, currentSnapshot, session)
  };
}

/**
 * Creates a complete AiExplainRequest ready for dispatch to /api/ai/explain.
 */
export function createExplainRequest(
  questionType: QuestionType,
  userPrompt: string | undefined,
  input: AdapterInput
): AiExplainRequest {
  const context = buildExecutionContext(input);
  return {
    questionType,
    userPrompt: userPrompt ? userPrompt.slice(0, 1000) : undefined,
    context
  };
}
