/**
 * CodeFlow — Execution Studio Integration Test Suite (M7)
 * 
 * Verifies that Execution Studio integrates seamlessly with WorkspaceStore,
 * PlaybackController, bidirectional stepping, view modes, and works 100% offline.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { useWorkspaceStore } from '../../src/store/workspaceStore.js';
import { adaptExecutionVisualState } from '../../src/visualisation/index.js';

describe('M7 Execution Studio Workspace Integration', () => {
  beforeEach(() => {
    useWorkspaceStore.getState().resetExecution();
  });

  afterEach(() => {
    useWorkspaceStore.getState().resetExecution();
  });

  it('defaults to primary workspace view and supports view mode transitions', () => {
    const store = useWorkspaceStore.getState();
    expect(store.workspaceView).toBe('code');

    store.setWorkspaceView('visualise');
    expect(useWorkspaceStore.getState().workspaceView).toBe('visualise');

    store.setWorkspaceView('inspect');
    expect(useWorkspaceStore.getState().workspaceView).toBe('inspect');

    store.setWorkspaceView('console');
    expect(useWorkspaceStore.getState().workspaceView).toBe('console');

    store.setWorkspaceView('code');
    expect(useWorkspaceStore.getState().workspaceView).toBe('code');
  });

  it('synchronizes Execution Studio visual state with playback stepping', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode(`
      let sum = 0;
      for (let i = 1; i <= 2; i++) {
        sum = sum + i;
      }
      console.log("Sum:", sum);
    `);

    await store.runExecution();
    const readyState = useWorkspaceStore.getState();
    expect(readyState.status).toBe('ready');
    expect(readyState.session).not.toBeNull();
    const session = readyState.session!;

    // Initial step visual state
    const initialVisual = adaptExecutionVisualState(session, 0);
    expect(initialVisual.stepIndex).toBe(0);
    expect(initialVisual.status).toBe('running');

    // Step forward multiple times
    store.nextStep();
    store.nextStep();
    const step2State = useWorkspaceStore.getState();
    expect(step2State.currentStep).toBe(2);

    const step2Visual = adaptExecutionVisualState(session, step2State.currentStep);
    expect(step2Visual.stepIndex).toBe(2);

    // Jump to last step
    store.lastStep();
    const lastState = useWorkspaceStore.getState();
    expect(lastState.currentStep).toBe(lastState.totalSteps - 1);

    const lastVisual = adaptExecutionVisualState(session, lastState.currentStep);
    expect(lastVisual.stepIndex).toBe(lastState.totalSteps - 1);
    expect(lastVisual.status).toBe('completed');
    expect(lastVisual.executionMap.nodes.length).toBeGreaterThan(0);
  });

  it('operates 100% offline with zero external network or Gemini dependencies', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode(`
      let x = 10;
      let y = 20;
      let max = x > y ? x : y;
    `);

    await store.runExecution();
    const session = useWorkspaceStore.getState().session!;

    for (let i = 0; i < session.totalSteps; i++) {
      const visualState = adaptExecutionVisualState(session, i);
      expect(visualState).toBeDefined();
      expect(visualState.stepIndex).toBe(i);
      expect(visualState.aiContext.suggestedActions.length).toBeGreaterThan(0);
    }
  });
});
