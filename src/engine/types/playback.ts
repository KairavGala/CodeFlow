/**
 * CodeFlow — Playback Controller Types
 * 
 * Defines contracts for bidirectional execution navigation, stepping,
 * and playback state management.
 */

import { ExecutionSnapshot } from './snapshot.js';
import { ExecutionEvent } from './events.js';

export type PlaybackStatus = 'idle' | 'paused' | 'playing' | 'completed' | 'error';

export interface PlaybackState {
  stepIndex: number;
  totalSteps: number;
  currentSnapshot: ExecutionSnapshot | null;
  currentEvent: ExecutionEvent | null;
  status: PlaybackStatus;
  speedMs: number;
  canStepForward: boolean;
  canStepBackward: boolean;
}

export type PlaybackListener = (state: PlaybackState) => void;

export interface PlaybackOptions {
  /** Initial step index to seek to (default: 0) */
  initialStep?: number;
  /** Milliseconds delay between auto-play steps (default: 500) */
  speedMs?: number;
  /** Whether to immediately start playback (default: false) */
  autoPlay?: boolean;
}
