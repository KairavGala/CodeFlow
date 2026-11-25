/**
 * CodeFlow — Execution Session Architecture
 * 
 * High-level orchestration model bundling source code, execution results,
 * chronological timeline, state snapshots, and playback controller for M4 visual consumption.
 */

import { ExecutionEvent } from '../types/events.js';
import {
  EnvironmentSnapshotRecord,
  ExecutionSnapshot,
  HeapEntitySnapshot,
  StackFrameSnapshot
} from '../types/snapshot.js';
import { ConsoleLogEntry, ExecutionResult } from '../types/options.js';
import { PlaybackController } from '../playback/PlaybackController.js';

export class ExecutionSession {
  public readonly source: string;
  public readonly result: ExecutionResult;
  public readonly timeline: ExecutionEvent[];
  public readonly snapshots: ExecutionSnapshot[];
  public readonly playback: PlaybackController;

  constructor(source: string, result: ExecutionResult) {
    this.source = source;
    this.result = result;
    this.timeline = result.timeline ?? [];
    this.snapshots = result.snapshots ?? [];
    this.playback = new PlaybackController(this.timeline, this.snapshots);
  }

  /**
   * Total number of recorded execution steps / snapshots.
   */
  public get totalSteps(): number {
    return this.snapshots.length;
  }

  /**
   * Retrieves the execution snapshot at the specified 0-based step index.
   */
  public getSnapshot(stepIndex: number): ExecutionSnapshot | null {
    if (stepIndex >= 0 && stepIndex < this.snapshots.length) {
      return this.snapshots[stepIndex];
    }
    return null;
  }

  /**
   * Retrieves the execution event at the specified 0-based step index.
   */
  public getEvent(stepIndex: number): ExecutionEvent | null {
    if (stepIndex >= 0 && stepIndex < this.timeline.length) {
      return this.timeline[stepIndex];
    }
    return null;
  }

  /**
   * Retrieves the call stack frames at the specified step index.
   */
  public getCallStackAt(stepIndex: number): StackFrameSnapshot[] {
    const snap = this.getSnapshot(stepIndex);
    return snap ? snap.callStack : [];
  }

  /**
   * Retrieves a specific lexical environment record by its environmentId at a step index.
   */
  public getEnvironmentRecordAt(stepIndex: number, envId: string): EnvironmentSnapshotRecord | null {
    const snap = this.getSnapshot(stepIndex);
    if (!snap) return null;
    return snap.environments[envId] ?? null;
  }

  /**
   * Retrieves a specific heap entity by heapId at a step index.
   */
  public getHeapEntityAt(stepIndex: number, heapId: string): HeapEntitySnapshot | null {
    const snap = this.getSnapshot(stepIndex);
    if (!snap) return null;
    return snap.heap[heapId] ?? null;
  }

  /**
   * Retrieves cumulative console log output at the specified step index.
   */
  public getConsoleOutputAt(stepIndex: number): ConsoleLogEntry[] {
    const snap = this.getSnapshot(stepIndex);
    return snap ? snap.consoleOutput : [];
  }

  /**
   * Convenience lookup returning a key-value dictionary of variable names to their values
   * in the active environment (or specified environmentId) at a step index.
   */
  public getVariablesAt(stepIndex: number, envId?: string): Record<string, any> {
    const snap = this.getSnapshot(stepIndex);
    if (!snap) return {};
    const targetEnvId = envId ?? snap.activeEnvironmentId;
    const envRecord = snap.environments[targetEnvId];
    if (!envRecord) return {};

    const vars: Record<string, any> = {};
    for (const [name, binding] of Object.entries(envRecord.bindings)) {
      vars[name] = binding.value;
    }
    return vars;
  }

  /**
   * Retrieves original JavaScript source code.
   */
  public getSourceCode(): string {
    return this.source;
  }

  /**
   * Disposes the internal playback controller timers and subscriptions.
   */
  public dispose(): void {
    this.playback.dispose();
  }
}
