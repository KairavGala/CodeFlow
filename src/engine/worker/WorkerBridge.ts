/**
 * CodeFlow — Web Worker Bridge Subsystem
 * 
 * Manages Web Worker lifecycle, asynchronous execution dispatch, timeout abort guards,
 * cancellation, and serialization safety between main UI thread and execution worker.
 */

import { ExecutionResult, InterpreterOptions } from '../types/options.js';
import { WorkerRequest, WorkerResponse } from '../types/worker.js';
import { ResourceLimitError } from '../errors/InterpreterError.js';
import { handleWorkerMessage } from './execution.worker.js';

export interface WorkerLike {
  postMessage(message: any): void;
  addEventListener?(type: 'message' | 'error', listener: (event: any) => void): void;
  removeEventListener?(type: 'message' | 'error', listener: (event: any) => void): void;
  onmessage?: ((event: any) => void) | null;
  onerror?: ((event: any) => void) | null;
  onmessageerror?: ((event: any) => void) | null;
  terminate(): void;
}

/**
 * Formats browser ErrorEvent, Event, or Error objects into meaningful user-facing diagnostics.
 */
export function formatWorkerError(err: any): string {
  if (!err) return 'Unknown worker error occurred.';
  if (typeof err === 'string') return err;
  if (err instanceof Error) return err.message;

  const parts: string[] = [];

  if (err.message && typeof err.message === 'string') {
    parts.push(err.message);
  } else if (err.error && typeof err.error.message === 'string') {
    parts.push(err.error.message);
  }

  const filename = err.filename || err.error?.filename;
  const lineno = err.lineno ?? err.error?.lineno;
  const colno = err.colno ?? err.error?.colno;

  if (filename) {
    const fileBase = String(filename).split('/').pop()?.split('\\').pop() || String(filename);
    const loc = lineno ? (colno ? `:${lineno}:${colno}` : `:${lineno}`) : '';
    parts.push(`at ${fileBase}${loc}`);
  } else if (lineno) {
    parts.push(`at line ${lineno}${colno ? `:${colno}` : ''}`);
  }

  if (parts.length > 0) {
    return parts.join(' ');
  }

  if (err.type === 'error') {
    return 'Worker failed to load or initialize (script load failure, MIME type mismatch, or network error).';
  }

  return String(err);
}

export interface WorkerBridgeOptions {
  /** Optional custom worker factory (for testing or custom worker thread runners) */
  workerFactory?: () => WorkerLike;
  /** Default timeout in milliseconds (default: 3000) */
  defaultTimeoutMs?: number;
}

interface PendingExecution {
  id: string;
  resolve: (result: ExecutionResult) => void;
  reject: (error: any) => void;
  timer: ReturnType<typeof setTimeout> | null;
  timeoutMs: number;
}

export class WorkerBridge {
  private worker: WorkerLike | null = null;
  private pending: PendingExecution | null = null;
  private nextRequestId = 1;
  private readonly options: WorkerBridgeOptions;

  constructor(options: WorkerBridgeOptions = {}) {
    this.options = options;
  }

  /**
   * Initializes or gets the active worker instance.
   */
  private getWorker(): WorkerLike {
    if (!this.worker) {
      this.worker = this.createWorker();
      this.attachWorkerListeners(this.worker);
    }
    return this.worker;
  }

  /**
   * Creates a worker instance depending on environment capability or custom factory.
   */
  private createWorker(): WorkerLike {
    if (this.options.workerFactory) {
      return this.options.workerFactory();
    }

    if (typeof Worker !== 'undefined') {
      try {
        return new Worker(new URL('./execution.worker.ts', import.meta.url), {
          type: 'module'
        });
      } catch {
        // Fall back to inline worker if Worker instantiation failed
      }
    }

    return this.createInlineWorkerFallback();
  }

  /**
   * Fallback asynchronous worker runner for Node / test environments.
   */
  private createInlineWorkerFallback(): WorkerLike {
    let isTerminated = false;
    let activeTimer: ReturnType<typeof setTimeout> | null = null;

    const mockWorker: WorkerLike = {
      postMessage: (msg: WorkerRequest) => {
        if (isTerminated) return;
        activeTimer = setTimeout(() => {
          if (isTerminated) return;
          handleWorkerMessage(msg, (response: WorkerResponse) => {
            if (isTerminated) return;
            if (typeof mockWorker.onmessage === 'function') {
              mockWorker.onmessage({ data: response });
            }
          });
        }, 0);
      },
      terminate: () => {
        isTerminated = true;
        if (activeTimer) {
          clearTimeout(activeTimer);
          activeTimer = null;
        }
      }
    };

    return mockWorker;
  }

  /**
   * Binds message and error handlers to the worker instance.
   */
  private attachWorkerListeners(worker: WorkerLike): void {
    worker.onmessage = (event: { data: WorkerResponse }) => {
      this.handleResponse(event.data);
    };

    worker.onerror = (err: any) => {
      if (this.pending) {
        const { reject, timer } = this.pending;
        if (timer) clearTimeout(timer);
        this.pending = null;
        reject(new Error(`Execution worker encountered an error: ${formatWorkerError(err)}`));
      }
      this.terminateCurrentWorker();
    };

    if ('onmessageerror' in worker || typeof (worker as any).onmessageerror !== 'undefined') {
      (worker as any).onmessageerror = (err: any) => {
        if (this.pending) {
          const { reject, timer } = this.pending;
          if (timer) clearTimeout(timer);
          this.pending = null;
          reject(new Error(`Worker message serialization error: ${formatWorkerError(err)}`));
        }
        this.terminateCurrentWorker();
      };
    }
  }

  /**
   * Dispatches and monitors JavaScript execution in the worker thread.
   */
  public execute(source: string, options?: InterpreterOptions): Promise<ExecutionResult> {
    // If an execution is already pending, abort it first
    if (this.pending) {
      this.cancel();
    }

    const id = `exec-${this.nextRequestId++}`;
    const timeoutMs =
      options?.limits?.maxExecutionDurationMs ??
      this.options.defaultTimeoutMs ??
      3000;

    return new Promise<ExecutionResult>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | null = null;

      if (timeoutMs > 0) {
        timer = setTimeout(() => {
          if (this.pending && this.pending.id === id) {
            this.pending = null;
            this.terminateCurrentWorker();
            reject(
              new ResourceLimitError(
                'maxExecutionDurationMs',
                timeoutMs,
                `Execution timed out after ${timeoutMs}ms.`
              )
            );
          }
        }, timeoutMs);
      }

      this.pending = { id, resolve, reject, timer, timeoutMs };

      const worker = this.getWorker();
      const request: WorkerRequest = {
        type: 'EXECUTE',
        id,
        payload: {
          source,
          options
        }
      };

      try {
        worker.postMessage(request);
      } catch (postErr) {
        if (timer) clearTimeout(timer);
        this.pending = null;
        reject(postErr);
      }
    });
  }

  /**
   * Handles incoming worker message responses.
   */
  private handleResponse(response: WorkerResponse): void {
    if (!this.pending || this.pending.id !== response.id) {
      return;
    }

    const { resolve, reject, timer } = this.pending;
    if (timer) clearTimeout(timer);
    this.pending = null;

    switch (response.type) {
      case 'SUCCESS':
        resolve(response.result);
        break;

      case 'ERROR':
        resolve({
          success: false,
          result: undefined,
          stdout: [],
          instructionCount: response.instructionCount,
          error: response.error,
          environmentSummary: {},
          heapSummary: {},
          timeline: response.partialTimeline,
          snapshots: response.partialSnapshots
        });
        break;

      case 'CANCELLED':
        reject(new Error('Execution was cancelled.'));
        break;

      default:
        break;
    }
  }

  /**
   * Cancels the active execution, halts the worker, and spawns a fresh worker instance.
   */
  public cancel(): void {
    if (this.pending) {
      const { id, reject, timer } = this.pending;
      if (timer) clearTimeout(timer);
      this.pending = null;

      try {
        this.worker?.postMessage({ type: 'CANCEL', id });
      } catch {
        // Ignore message error if worker is already dead
      }

      this.terminateCurrentWorker();
      reject(new Error('Execution was cancelled.'));
    } else {
      this.terminateCurrentWorker();
    }
  }

  /**
   * Immediately terminates the running worker and clears the reference.
   */
  private terminateCurrentWorker(): void {
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // Ignore termination error
      }
      this.worker = null;
    }
  }

  /**
   * Disposes all resources, cancels pending executions, and terminates worker.
   */
  public dispose(): void {
    if (this.pending) {
      const { reject, timer } = this.pending;
      if (timer) clearTimeout(timer);
      this.pending = null;
      reject(new Error('WorkerBridge was disposed.'));
    }
    this.terminateCurrentWorker();
  }
}
