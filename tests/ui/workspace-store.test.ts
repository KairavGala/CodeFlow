/**
 * CodeFlow — M4 Frontend & Workspace Integration Tests
 * 
 * Verifies real data flow across Zustand workspace store, Monaco line mapping,
 * Worker-based execution dispatch, PlaybackController wiring, and panel data fidelity.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { useWorkspaceStore } from '../../src/store/workspaceStore.js';
import { EXAMPLE_PROGRAMS } from '../../src/examples/examplePrograms.js';

describe('M4 Workspace State & Engine Integration', () => {
  beforeEach(() => {
    useWorkspaceStore.getState().resetExecution();
  });

  afterEach(() => {
    useWorkspaceStore.getState().resetExecution();
  });

  it('initializes with default state and allows loading curated example programs', () => {
    const state = useWorkspaceStore.getState();
    expect(state.status).toBe('idle');
    expect(state.isExecuting).toBe(false);
    expect(state.currentStep).toBe(0);
    expect(state.totalSteps).toBe(0);
    expect(state.session).toBeNull();
    expect(state.error).toBeNull();

    // Load closure example
    const closureExample = EXAMPLE_PROGRAMS.find((p) => p.id === 'closures');
    expect(closureExample).toBeDefined();

    state.loadExample(closureExample!.code);
    expect(useWorkspaceStore.getState().sourceCode).toBe(closureExample!.code);
    expect(useWorkspaceStore.getState().status).toBe('idle');
  });

  it('executes user code via Worker bridge and initializes interactive session', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode(`
      let a = 10;
      let b = 20;
      let sum = a + b;
      console.log("Result:", sum);
    `);

    await store.runExecution();

    const readyState = useWorkspaceStore.getState();
    expect(readyState.status).toBe('ready');
    expect(readyState.isExecuting).toBe(false);
    expect(readyState.session).not.toBeNull();
    expect(readyState.totalSteps).toBeGreaterThan(4);
    expect(readyState.currentStep).toBe(0);
    expect(readyState.canStepForward).toBe(true);
    expect(readyState.canStepBackward).toBe(false);
  });

  it('navigates bidirectionally and updates active line and snapshot state', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode(`
      let counter = 1;
      counter = 2;
      counter = 3;
    `);

    await store.runExecution();
    const s = useWorkspaceStore.getState();
    expect(s.totalSteps).toBeGreaterThan(3);

    // Initial step 0
    expect(useWorkspaceStore.getState().currentStep).toBe(0);
    const initialLine = useWorkspaceStore.getState().activeLine;
    expect(initialLine).not.toBeNull();

    // Next step
    s.nextStep();
    expect(useWorkspaceStore.getState().currentStep).toBe(1);
    expect(useWorkspaceStore.getState().canStepBackward).toBe(true);

    // Jump to last step
    s.lastStep();
    const lastStepIndex = useWorkspaceStore.getState().currentStep;
    expect(lastStepIndex).toBe(s.totalSteps - 1);
    expect(useWorkspaceStore.getState().canStepForward).toBe(false);

    // Verify final variable value
    const finalSnap = useWorkspaceStore.getState().currentSnapshot;
    expect(finalSnap).not.toBeNull();
    const finalEnv = finalSnap!.environments[finalSnap!.activeEnvironmentId];
    expect(finalEnv.bindings['counter'].value).toBe(3);

    // Step backward to where counter was 2
    s.previousStep();
    const prevSnap = useWorkspaceStore.getState().currentSnapshot;
    expect(prevSnap).not.toBeNull();
    expect(useWorkspaceStore.getState().currentStep).toBe(lastStepIndex - 1);
  });

  it('arbitrary jumpToStep directly restores exact point-in-time snapshot', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode(`
      let x = 100;
      let y = 200;
      let z = x + y;
    `);

    await store.runExecution();
    const s = useWorkspaceStore.getState();

    s.jumpToStep(2);
    expect(useWorkspaceStore.getState().currentStep).toBe(2);
    expect(useWorkspaceStore.getState().currentSnapshot?.stepIndex).toBe(2);

    s.jumpToStep(0);
    expect(useWorkspaceStore.getState().currentStep).toBe(0);
    expect(useWorkspaceStore.getState().currentSnapshot?.stepIndex).toBe(0);
  });

  it('synchronizes console output history with playback navigation', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode(`
      console.log("First log");
      let x = 5;
      console.log("Second log");
    `);

    await store.runExecution();
    const s = useWorkspaceStore.getState();

    // At step 0, no logs output yet
    s.firstStep();
    expect(useWorkspaceStore.getState().currentSnapshot?.consoleOutput.length).toBe(0);

    // At final step, both logs exist
    s.lastStep();
    const fullLogs = useWorkspaceStore.getState().currentSnapshot?.consoleOutput;
    expect(fullLogs?.length).toBe(2);
    expect(fullLogs?.[0].raw).toBe('First log');
    expect(fullLogs?.[1].raw).toBe('Second log');

    // Step backward: second log disappears
    s.jumpToStep(2);
    const midLogs = useWorkspaceStore.getState().currentSnapshot?.consoleOutput;
    expect(midLogs?.length).toBeLessThanOrEqual(1);
  });

  it('reflects simulated heap entities and pointer aliasing accurately', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode(`
      let origin = { val: 42 };
      let mirror = origin;
      mirror.val = 99;
    `);

    await store.runExecution();
    const s = useWorkspaceStore.getState();
    s.lastStep();

    const snapshot = useWorkspaceStore.getState().currentSnapshot;
    expect(snapshot).not.toBeNull();

    const env = snapshot!.environments[snapshot!.activeEnvironmentId];
    const originVal = env.bindings['origin'].value;
    const mirrorVal = env.bindings['mirror'].value;

    expect(originVal.__ref).toBeDefined();
    expect(originVal.__ref).toBe(mirrorVal.__ref);

    const heapEntity = snapshot!.heap[originVal.__ref];
    expect(heapEntity).toBeDefined();
    expect(heapEntity.properties.val).toBe(99);
  });

  it('captures runtime and syntax errors, populating error state and errorLine', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode(`
      let a = 1;
      let b = missingVariable + 2;
    `);

    await store.runExecution();
    const state = useWorkspaceStore.getState();

    expect(state.status).toBe('error');
    expect(state.error).not.toBeNull();
    expect(state.error?.message).toContain('missingVariable is not defined');
    expect(state.errorLine).toBe(3);
  });

  it('handles resetExecution and cancels active workers without leaks', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode('let test = 123;');
    await store.runExecution();

    expect(useWorkspaceStore.getState().status).toBe('ready');

    store.resetExecution();
    const resetState = useWorkspaceStore.getState();
    expect(resetState.status).toBe('idle');
    expect(resetState.session).toBeNull();
    expect(resetState.currentStep).toBe(0);
    expect(resetState.totalSteps).toBe(0);
    expect(resetState.error).toBeNull();
  });
});
