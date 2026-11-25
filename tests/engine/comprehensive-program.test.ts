/**
 * CodeFlow — Comprehensive End-to-End Execution & Playback Test
 * 
 * Verifies full execution lifecycle, timeline event sequencing, snapshot accuracy,
 * and bidirectional stepping on a realistic program combining scopes, closures,
 * control flow, loops, heap objects, arrays, and console output.
 */

import { describe, it, expect } from 'vitest';
import { createExecutionSession } from '../../src/engine/index.js';

describe('Comprehensive Program Execution & Bidirectional Verification', () => {
  const sourceCode = `
    const factor = 2;
    var appName = "ExecutionTracker";
    let store = { count: 0, entries: [] };

    function calculate(val) {
      let base = val * factor;
      if (base > 10) {
        let boost = 5;
        base = base + boost;
      }
      return base;
    }

    let inputs = [3, 6];
    for (let i = 0; i < inputs.length; i = i + 1) {
      let result = calculate(inputs[i]);
      store.entries[i] = result;
      store.count = store.count + result;
    }

    let alias = store;
    alias.finished = true;

    console.log("Final Count:", store.count);
  `;

  it('records complete execution sequence with timeline and snapshots', () => {
    const session = createExecutionSession(sourceCode);
    expect(session.result.success).toBe(true);
    expect(session.totalSteps).toBeGreaterThan(30);

    const timeline = session.timeline;
    expect(timeline[0].type).toBe('program_start');
    expect(timeline[timeline.length - 1].type).toBe('program_complete');

    // Verify key event types occurred
    const eventTypes = new Set(timeline.map(e => e.type));
    expect(eventTypes.has('variable_declare')).toBe(true);
    expect(eventTypes.has('variable_init')).toBe(true);
    expect(eventTypes.has('function_call')).toBe(true);
    expect(eventTypes.has('scope_enter')).toBe(true);
    expect(eventTypes.has('condition_evaluate')).toBe(true);
    expect(eventTypes.has('branch_enter')).toBe(true);
    expect(eventTypes.has('function_return')).toBe(true);
    expect(eventTypes.has('scope_exit')).toBe(true);
    expect(eventTypes.has('loop_iteration')).toBe(true);
    expect(eventTypes.has('heap_allocate')).toBe(true);
    expect(eventTypes.has('property_change')).toBe(true);
    expect(eventTypes.has('console_output')).toBe(true);

    // Verify final stdout
    expect(session.result.stdout.length).toBe(1);
    expect(session.result.stdout[0].raw).toBe('Final Count: 23');
  });

  it('guarantees identical state during forward and backward stepping', () => {
    const session = createExecutionSession(sourceCode);
    const playback = session.playback;
    const total = session.totalSteps;

    // 1. Collect all snapshots during sequential forward stepping
    const forwardSnapshots = [];
    playback.firstStep();
    forwardSnapshots.push(playback.getState().currentSnapshot);

    while (playback.getState().canStepForward) {
      playback.nextStep();
      forwardSnapshots.push(playback.getState().currentSnapshot);
    }

    expect(forwardSnapshots.length).toBe(total);

    // 2. Step backward from the end and verify exact snapshot matching
    const backwardSnapshots = [];
    backwardSnapshots.unshift(playback.getState().currentSnapshot);

    while (playback.getState().canStepBackward) {
      playback.previousStep();
      backwardSnapshots.unshift(playback.getState().currentSnapshot);
    }

    expect(backwardSnapshots.length).toBe(total);

    // 3. Compare forward and backward snapshots at every step
    for (let i = 0; i < total; i++) {
      const fwd = forwardSnapshots[i];
      const bwd = backwardSnapshots[i];
      expect(fwd).not.toBeNull();
      expect(bwd).not.toBeNull();
      expect(bwd?.stepIndex).toBe(fwd?.stepIndex);
      expect(bwd?.event.id).toBe(fwd?.event.id);
      expect(bwd?.activeEnvironmentId).toBe(fwd?.activeEnvironmentId);
    }
  });

  it('verifies exact variable and heap milestones across execution timeline', () => {
    const session = createExecutionSession(sourceCode);
    const playback = session.playback;

    // Seek to first step
    playback.firstStep();
    const initVars = session.getVariablesAt(playback.getState().stepIndex);
    // At start, factor is uninitialized in TDZ, appName is undefined (hoisted var)
    expect(initVars['appName']).toBeUndefined();

    // Seek to final step
    playback.lastStep();
    const finalVars = session.getVariablesAt(playback.getState().stepIndex);
    expect(finalVars['factor']).toBe(2);
    expect(finalVars['appName']).toBe('ExecutionTracker');

    const storeRef = finalVars['store'];
    const aliasRef = finalVars['alias'];
    expect(storeRef.__ref).toBe(aliasRef.__ref);

    const storeEntity = session.getHeapEntityAt(playback.getState().stepIndex, storeRef.__ref);
    expect(storeEntity).not.toBeNull();
    expect(storeEntity?.properties.count).toBe(23);
    expect(storeEntity?.properties.finished).toBe(true);

    const entriesRef = storeEntity?.properties.entries;
    const entriesEntity = session.getHeapEntityAt(playback.getState().stepIndex, entriesRef.__ref);
    expect(entriesEntity).not.toBeNull();
    expect(entriesEntity?.elements).toEqual([6, 17]);
  });

  it('verifies random-access arbitrary jump seeking', () => {
    const session = createExecutionSession(sourceCode);
    const playback = session.playback;
    const total = session.totalSteps;

    const testIndices = [0, Math.floor(total / 4), Math.floor(total / 2), Math.floor((3 * total) / 4), total - 1];

    for (const target of testIndices) {
      playback.jumpToStep(target);
      const state = playback.getState();
      expect(state.stepIndex).toBe(target);
      expect(state.currentSnapshot).toBe(session.snapshots[target]);
      expect(state.currentEvent).toBe(session.timeline[target]);
    }
  });
});
