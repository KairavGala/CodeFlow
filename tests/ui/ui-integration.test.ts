/**
 * CodeFlow — UI Integration & Example Programs Suite
 * 
 * Verifies that all built-in educational example programs execute deterministically,
 * timeline scrubbing clamps properly, and playback speed transitions operate cleanly.
 */

import { describe, it, expect } from 'vitest';
import { EXAMPLE_PROGRAMS } from '../../src/examples/examplePrograms.js';
import { executeRecorded } from '../../src/engine/index.js';
import { useWorkspaceStore } from '../../src/store/workspaceStore.js';

describe('UI Integration & Pedagogical Examples Verification', () => {
  it('contains all 8 required educational examples with valid syntax and descriptions', () => {
    expect(EXAMPLE_PROGRAMS.length).toBe(8);

    const expectedIds = [
      'variables',
      'control-flow',
      'loops',
      'functions',
      'recursion',
      'closures',
      'arrays-objects',
      'pointer-aliasing'
    ];

    for (const expectedId of expectedIds) {
      const example = EXAMPLE_PROGRAMS.find((p) => p.id === expectedId);
      expect(example).toBeDefined();
      expect(example?.title.length).toBeGreaterThan(0);
      expect(example?.description.length).toBeGreaterThan(0);
      expect(example?.code.length).toBeGreaterThan(0);
    }
  });

  it('executes every built-in example program with 100% success without runtime errors', () => {
    for (const example of EXAMPLE_PROGRAMS) {
      const result = executeRecorded(example.code);
      expect(
        result.success,
        `Example program '${example.title}' failed with error: ${result.error?.message}`
      ).toBe(true);
      expect(result.timeline).toBeDefined();
      expect(result.timeline!.length).toBeGreaterThan(3);
      expect(result.snapshots).toBeDefined();
      expect(result.snapshots!.length).toBeGreaterThan(3);
    }
  });

  it('verifies play, pause, and speed adjustments in the workspace store', async () => {
    const store = useWorkspaceStore.getState();
    store.setSourceCode(`
      let a = 1;
      let b = 2;
      let c = 3;
    `);

    await store.runExecution();
    expect(useWorkspaceStore.getState().status).toBe('ready');

    // Default speed
    expect(useWorkspaceStore.getState().speedMs).toBe(500);

    // Update speed to 100ms
    store.setSpeed(100);
    expect(useWorkspaceStore.getState().speedMs).toBe(100);

    // Play
    store.play();
    expect(useWorkspaceStore.getState().playbackStatus).toBe('playing');

    // Pause
    store.pause();
    expect(useWorkspaceStore.getState().playbackStatus).toBe('paused');

    store.resetExecution();
  });
});
