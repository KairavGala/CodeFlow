/**
 * CodeFlow — Web Worker Communication Protocol
 * 
 * Strongly typed request/response messages for isolated worker execution.
 */

import { ExecutionEvent } from './events.js';
import { ExecutionSnapshot } from './snapshot.js';
import { ExecutionResult, InterpreterOptions } from './options.js';
import { SerializableError } from './error.js';

export interface WorkerExecutePayload {
  source: string;
  options?: InterpreterOptions;
}

export type WorkerRequest =
  | { type: 'EXECUTE'; id: string; payload: WorkerExecutePayload }
  | { type: 'CANCEL'; id: string };

export type WorkerResponse =
  | {
      type: 'SUCCESS';
      id: string;
      result: ExecutionResult;
      timeline: ExecutionEvent[];
      snapshots: ExecutionSnapshot[];
      instructionCount: number;
      executionTimeMs: number;
    }
  | {
      type: 'ERROR';
      id: string;
      error: SerializableError;
      partialTimeline: ExecutionEvent[];
      partialSnapshots: ExecutionSnapshot[];
      instructionCount: number;
    }
  | {
      type: 'PROGRESS';
      id: string;
      stepCount: number;
      instructionCount: number;
    }
  | {
      type: 'CANCELLED';
      id: string;
    };
