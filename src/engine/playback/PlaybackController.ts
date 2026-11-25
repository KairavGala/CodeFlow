/**
 * CodeFlow — Playback Controller Subsystem
 * 
 * Provides deterministic bidirectional execution navigation, forward/backward
 * stepping, arbitrary jump seeking, auto-play animation timing, and reactive state
 * change subscriptions for visual workspaces.
 */

import { ExecutionEvent } from '../types/events.js';
import { ExecutionSnapshot } from '../types/snapshot.js';
import { PlaybackListener, PlaybackOptions, PlaybackState, PlaybackStatus } from '../types/playback.js';

export class PlaybackController {
  private readonly timeline: ExecutionEvent[];
  private readonly snapshots: ExecutionSnapshot[];
  private stepIndex: number = 0;
  private status: PlaybackStatus = 'idle';
  private speedMs: number = 500;
  private timer: ReturnType<typeof setInterval> | null = null;
  private listeners: Set<PlaybackListener> = new Set();

  constructor(
    timeline: ExecutionEvent[],
    snapshots: ExecutionSnapshot[],
    options?: PlaybackOptions
  ) {
    this.timeline = timeline;
    this.snapshots = snapshots;
    this.speedMs = options?.speedMs ?? 500;

    const total = this.snapshots.length;
    if (total > 0) {
      const initial = options?.initialStep ?? 0;
      this.stepIndex = Math.max(0, Math.min(initial, total - 1));
      this.status = this.stepIndex === total - 1 ? 'completed' : 'paused';
    } else {
      this.stepIndex = 0;
      this.status = 'idle';
    }

    if (options?.autoPlay && total > 1 && this.stepIndex < total - 1) {
      this.play();
    }
  }

  /**
   * Retrieves the current immutable playback state.
   */
  public getState(): PlaybackState {
    const totalSteps = this.snapshots.length;
    const currentSnapshot =
      totalSteps > 0 && this.stepIndex >= 0 && this.stepIndex < totalSteps
        ? this.snapshots[this.stepIndex]
        : null;
    const currentEvent =
      totalSteps > 0 && this.stepIndex >= 0 && this.stepIndex < this.timeline.length
        ? this.timeline[this.stepIndex]
        : null;

    return {
      stepIndex: this.stepIndex,
      totalSteps,
      currentSnapshot,
      currentEvent,
      status: this.status,
      speedMs: this.speedMs,
      canStepForward: totalSteps > 0 && this.stepIndex < totalSteps - 1,
      canStepBackward: totalSteps > 0 && this.stepIndex > 0
    };
  }

  /**
   * Subscribes a listener to playback state changes.
   * Immediately invokes listener with current state and returns an unsubscribe callback.
   */
  public subscribe(listener: PlaybackListener): () => void {
    this.listeners.add(listener);
    try {
      listener(this.getState());
    } catch {
      // Avoid subscriber startup exception
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Broadcasts updated state to all registered listeners.
   */
  private notify(): void {
    const state = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(state);
      } catch {
        // Listener error isolation
      }
    }
  }

  /**
   * Navigates to the first execution step (index 0).
   */
  public firstStep(): PlaybackState {
    this.pause();
    return this.jumpToStep(0);
  }

  /**
   * Navigates to the final recorded execution step.
   */
  public lastStep(): PlaybackState {
    this.pause();
    const last = Math.max(0, this.snapshots.length - 1);
    return this.jumpToStep(last);
  }

  /**
   * Advances execution forward by exactly one step.
   */
  public nextStep(): PlaybackState {
    this.pause();
    if (this.stepIndex < this.snapshots.length - 1) {
      this.stepIndex++;
      this.status = this.stepIndex === this.snapshots.length - 1 ? 'completed' : 'paused';
      this.notify();
    }
    return this.getState();
  }

  /**
   * Steps execution backward by exactly one step with instant, exact state restoration.
   */
  public previousStep(): PlaybackState {
    this.pause();
    if (this.stepIndex > 0) {
      this.stepIndex--;
      this.status = 'paused';
      this.notify();
    }
    return this.getState();
  }

  /**
   * Jumps directly to an arbitrary step index with bounds clamping.
   */
  public jumpToStep(targetIndex: number): PlaybackState {
    this.pause();
    const total = this.snapshots.length;
    if (total === 0) {
      this.stepIndex = 0;
      this.status = 'idle';
      this.notify();
      return this.getState();
    }

    const clamped = Math.max(0, Math.min(targetIndex, total - 1));
    if (this.stepIndex !== clamped) {
      this.stepIndex = clamped;
      this.status = this.stepIndex === total - 1 ? 'completed' : 'paused';
      this.notify();
    }
    return this.getState();
  }

  /**
   * Restarts execution playback from step 0.
   */
  public restart(): PlaybackState {
    this.pause();
    this.stepIndex = 0;
    this.status = this.snapshots.length > 0 ? 'paused' : 'idle';
    this.notify();
    return this.getState();
  }

  /**
   * Starts automatic timed forward stepping.
   */
  public play(speedMs?: number): void {
    if (speedMs !== undefined && speedMs > 0) {
      this.speedMs = speedMs;
    }

    if (this.snapshots.length <= 1) {
      return;
    }

    if (this.stepIndex >= this.snapshots.length - 1) {
      // Loop or restart from beginning if currently at the end
      this.stepIndex = 0;
    }

    this.clearTimer();
    this.status = 'playing';
    this.notify();

    this.timer = setInterval(() => {
      if (this.stepIndex < this.snapshots.length - 1) {
        this.stepIndex++;
        if (this.stepIndex >= this.snapshots.length - 1) {
          this.status = 'completed';
          this.clearTimer();
        }
        this.notify();
      } else {
        this.status = 'completed';
        this.clearTimer();
        this.notify();
      }
    }, this.speedMs);
  }

  /**
   * Pauses automatic timed playback.
   */
  public pause(): void {
    if (this.status === 'playing') {
      this.clearTimer();
      this.status = 'paused';
      this.notify();
    } else {
      this.clearTimer();
    }
  }

  /**
   * Adjusts auto-play speed in milliseconds.
   */
  public setSpeed(speedMs: number): void {
    if (speedMs <= 0) return;
    this.speedMs = speedMs;
    if (this.status === 'playing') {
      this.clearTimer();
      this.play();
    } else {
      this.notify();
    }
  }

  /**
   * Cleans up timers and clears listener subscriptions.
   */
  public dispose(): void {
    this.clearTimer();
    this.listeners.clear();
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
