/**
 * CodeFlow — Playback Controller Tests
 * 
 * Verifies bidirectional stepping, exact historical state restoration,
 * arbitrary jumping, boundary clamping, auto-play animation, and subscriber notifications.
 */

import { describe, it, expect, vi } from 'vitest';
import { createExecutionSession, executeRecorded, PlaybackController } from '../../src/engine/index.js';

describe('PlaybackController Subsystem', () => {
  it('navigates forward and backward step by step', () => {
    const session = createExecutionSession(`
      let a = 1;
      let b = 2;
      let c = a + b;
    `);

    const playback = session.playback;
    const total = session.totalSteps;
    expect(total).toBeGreaterThan(4);

    // Initial state: starts at step 0
    let state = playback.getState();
    expect(state.stepIndex).toBe(0);
    expect(state.canStepBackward).toBe(false);
    expect(state.canStepForward).toBe(true);

    // Next step
    state = playback.nextStep();
    expect(state.stepIndex).toBe(1);
    expect(state.canStepBackward).toBe(true);

    // Next step again
    state = playback.nextStep();
    expect(state.stepIndex).toBe(2);

    // Previous step
    state = playback.previousStep();
    expect(state.stepIndex).toBe(1);

    // First step
    state = playback.firstStep();
    expect(state.stepIndex).toBe(0);

    // Last step
    state = playback.lastStep();
    expect(state.stepIndex).toBe(total - 1);
    expect(state.canStepForward).toBe(false);
    expect(state.status).toBe('completed');
  });

  it('restores exact historical state when stepping backward without re-executing code', () => {
    const session = createExecutionSession(`
      let counter = 10;
      counter = 20;
      counter = 30;
    `);

    const playback = session.playback;
    const total = session.totalSteps;

    // Navigate to the final step where counter === 30
    playback.lastStep();
    expect(session.getVariablesAt(playback.getState().stepIndex)['counter']).toBe(30);

    // Step backward to where counter was 20
    playback.jumpToStep(3);
    const midStateVars = session.getVariablesAt(playback.getState().stepIndex);
    expect(midStateVars['counter']).toBe(20);

    // Step backward further to where counter was initialized to 10
    playback.jumpToStep(2);
    const earlyStateVars = session.getVariablesAt(playback.getState().stepIndex);
    expect(earlyStateVars['counter']).toBe(10);
  });

  it('enforces boundary conditions and clamps out-of-range jumps', () => {
    const session = createExecutionSession('let x = 100;');
    const playback = session.playback;
    const total = session.totalSteps;

    // Stepping backward from 0 stays at 0
    playback.firstStep();
    let state = playback.previousStep();
    expect(state.stepIndex).toBe(0);

    // Stepping forward from last stays at last
    playback.lastStep();
    state = playback.nextStep();
    expect(state.stepIndex).toBe(total - 1);

    // Clamps negative jump to 0
    state = playback.jumpToStep(-999);
    expect(state.stepIndex).toBe(0);

    // Clamps excessive jump to last
    state = playback.jumpToStep(99999);
    expect(state.stepIndex).toBe(total - 1);
  });

  it('handles empty execution gracefully', () => {
    const playback = new PlaybackController([], []);
    const state = playback.getState();

    expect(state.stepIndex).toBe(0);
    expect(state.totalSteps).toBe(0);
    expect(state.currentSnapshot).toBeNull();
    expect(state.currentEvent).toBeNull();
    expect(state.canStepForward).toBe(false);
    expect(state.canStepBackward).toBe(false);

    // Navigations on empty playback should not throw
    expect(playback.nextStep().stepIndex).toBe(0);
    expect(playback.previousStep().stepIndex).toBe(0);
    expect(playback.jumpToStep(5).stepIndex).toBe(0);
  });

  it('notifies subscribers upon every navigation change and allows unsubscription', () => {
    const session = createExecutionSession('let a = 1; let b = 2;');
    const playback = session.playback;

    const listener = vi.fn();
    const unsubscribe = playback.subscribe(listener);

    // Initial immediate notification upon subscribe
    expect(listener).toHaveBeenCalledTimes(1);

    playback.nextStep();
    expect(listener).toHaveBeenCalledTimes(2);

    playback.jumpToStep(3);
    expect(listener).toHaveBeenCalledTimes(3);

    // Unsubscribe
    unsubscribe();
    playback.firstStep();
    expect(listener).toHaveBeenCalledTimes(3); // Should not increase
  });

  it('supports restart() returning to step 0', () => {
    const session = createExecutionSession('let val = 42;');
    const playback = session.playback;

    playback.lastStep();
    expect(playback.getState().stepIndex).toBeGreaterThan(0);

    const restarted = playback.restart();
    expect(restarted.stepIndex).toBe(0);
    expect(restarted.status).toBe('paused');
  });

  it('supports timed auto-play and pause', async () => {
    const session = createExecutionSession(`
      let a = 1;
      let b = 2;
      let c = 3;
    `);
    const playback = session.playback;

    playback.firstStep();
    expect(playback.getState().stepIndex).toBe(0);

    // Start auto-play with 20ms interval
    playback.play(20);
    expect(playback.getState().status).toBe('playing');

    // Wait for at least 2 steps to elapse
    await new Promise(resolve => setTimeout(resolve, 80));

    expect(playback.getState().stepIndex).toBeGreaterThanOrEqual(2);

    // Pause auto-play
    playback.pause();
    expect(playback.getState().status).toBe('paused');
    const pausedIndex = playback.getState().stepIndex;

    // Ensure it does not advance after pause
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(playback.getState().stepIndex).toBe(pausedIndex);

    playback.dispose();
  });
});
