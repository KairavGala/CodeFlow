/**
 * CodeFlow — Web Worker Execution Script
 * 
 * Runs JavaScript interpretation and execution recording in an isolated
 * Web Worker thread, keeping the main UI thread responsive.
 */

import { Interpreter } from '../interpreter/Interpreter.js';
import { WorkerRequest, WorkerResponse } from '../types/worker.js';

export function handleWorkerMessage(
  data: WorkerRequest,
  postResponse: (response: WorkerResponse) => void
): void {
  if (data.type === 'EXECUTE') {
    const startTime = Date.now();
    try {
      const interpreter = new Interpreter({
        limits: data.payload.options?.limits,
        initialGlobalBindings: data.payload.options?.initialGlobalBindings,
        recording: data.payload.options?.recording ?? true
      });

      const result = interpreter.execute(data.payload.source);
      const executionTimeMs = Date.now() - startTime;

      if (result.success) {
        postResponse({
          type: 'SUCCESS',
          id: data.id,
          result,
          timeline: result.timeline ?? [],
          snapshots: result.snapshots ?? [],
          instructionCount: result.instructionCount,
          executionTimeMs
        });
      } else {
        postResponse({
          type: 'ERROR',
          id: data.id,
          error: result.error ?? {
            name: 'RuntimeError',
            category: 'RUNTIME_GENERAL',
            message: 'Execution failed without explicit error details.',
            location: null
          },
          partialTimeline: result.timeline ?? [],
          partialSnapshots: result.snapshots ?? [],
          instructionCount: result.instructionCount
        });
      }
    } catch (err: any) {
      postResponse({
        type: 'ERROR',
        id: data.id,
        error: {
          name: err.name ?? 'Error',
          category: err.category ?? 'RUNTIME_GENERAL',
          message: err.message ?? String(err),
          location: err.location ?? null
        },
        partialTimeline: [],
        partialSnapshots: [],
        instructionCount: 0
      });
    }
  } else if (data.type === 'CANCEL') {
    postResponse({
      type: 'CANCELLED',
      id: data.id
    });
  }
}

// Attach listener if executed inside a browser Web Worker context
const globalScope = typeof globalThis !== 'undefined' ? (globalThis as any) : null;
if (globalScope && typeof globalScope.addEventListener === 'function' && typeof globalScope.postMessage === 'function') {
  globalScope.addEventListener('message', (event: any) => {
    handleWorkerMessage(event.data, (res: WorkerResponse) => {
      globalScope.postMessage(res);
    });
  });
}
