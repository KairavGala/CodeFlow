/**
 * CodeFlow — Visual Learning Engine Test Suite (M7)
 * 
 * Verifies the deterministic VisualStateAdapter across control-flow decisions,
 * loop iterations, function call stacks, recursion trees, memory references,
 * pointer aliasing, bidirectional playback, and AI context generation.
 */

import { describe, it, expect } from 'vitest';
import { createExecutionSession } from '../../src/engine/index.js';
import {
  adaptExecutionVisualState,
  createEmptyVisualState,
  extractHeapId
} from '../../src/visualisation/index.js';

describe('M7 Visual State Adapter Subsystem', () => {
  it('safely handles empty, null, and out-of-range sessions', () => {
    const emptyState = createEmptyVisualState();
    expect(emptyState.status).toBe('idle');
    expect(emptyState.nodes).toEqual([]);
    expect(emptyState.decision).toBeNull();
    expect(emptyState.loop).toBeNull();

    const fromNull = adaptExecutionVisualState(null, 0);
    expect(fromNull.status).toBe('idle');

    const session = createExecutionSession('let x = 1;');
    const clampedState = adaptExecutionVisualState(session, 9999);
    expect(clampedState.stepIndex).toBe(session.totalSteps - 1);
  });

  it('correctly extracts simulated heap identifiers from references', () => {
    expect(extractHeapId(null)).toBeNull();
    expect(extractHeapId(undefined)).toBeNull();
    expect(extractHeapId(42)).toBeNull();
    expect(extractHeapId('@heap-1')).toBe('heap-1');
    expect(extractHeapId('heap-3')).toBe('heap-3');
    expect(extractHeapId({ __ref: 'heap-5' })).toBe('heap-5');
  });

  describe('Control Flow & Decision Visualisation', () => {
    it('reconstructs true and false branch decisions from if/else statements', () => {
      const code = `
        let score = 85;
        if (score >= 80) {
          console.log("Passed");
        } else {
          console.log("Failed");
        }
      `;
      const session = createExecutionSession(code);

      // Find the condition_evaluate event step index
      const conditionStep = session.timeline.findIndex(e => e.type === 'condition_evaluate');
      expect(conditionStep).toBeGreaterThan(-1);

      const visualState = adaptExecutionVisualState(session, conditionStep);
      expect(visualState.decision).not.toBeNull();
      expect(visualState.decision?.evaluatedValue).toBe(true);
      expect(visualState.decision?.activeBranch).toBe('true');
      expect(visualState.decision?.conditionText).toContain('score >= 80');
      expect(visualState.aiContext.activeConcept).toBe('Control Flow & Branching');
    });

    it('records false branch outcomes and preserves decision history', () => {
      const code = `
        let score = 40;
        if (score >= 80) {
          console.log("Passed");
        } else {
          console.log("Failed");
        }
      `;
      const session = createExecutionSession(code);
      const finalState = adaptExecutionVisualState(session, session.totalSteps - 1);

      expect(finalState.decisionHistory.length).toBeGreaterThanOrEqual(1);
      const dec = finalState.decisionHistory[0];
      expect(dec.evaluatedValue).toBe(false);
      expect(dec.activeBranch).toBe('false');
    });
  });

  describe('Loop & Iteration Visualisation', () => {
    it('tracks for loop iterations, stages, and index variables', () => {
      const code = `
        let total = 0;
        for (let i = 0; i < 3; i++) {
          total = total + i;
        }
      `;
      const session = createExecutionSession(code);

      // Find step for iteration #2
      const iter2Step = session.timeline.findIndex(
        e => e.type === 'loop_iteration' && e.description.includes('#2')
      );
      expect(iter2Step).toBeGreaterThan(-1);

      const visualState = adaptExecutionVisualState(session, iter2Step);
      expect(visualState.loop).not.toBeNull();
      expect(visualState.loop?.loopType).toBe('for');
      expect(visualState.loop?.currentIteration).toBe(2);
      expect(visualState.loop?.iterationHistory.length).toBe(2);
      expect(visualState.loop?.indexVariable?.name).toBe('i');
      expect(visualState.aiContext.activeConcept).toBe('Iteration & Loops');
    });

    it('visualizes loop termination condition', () => {
      const code = `
        let i = 0;
        while (i < 2) {
          i = i + 1;
        }
      `;
      const session = createExecutionSession(code);
      const finalState = adaptExecutionVisualState(session, session.totalSteps - 1);

      expect(finalState.loop).not.toBeNull();
      expect(finalState.loop?.loopType).toBe('while');
      expect(finalState.loop?.totalIterationsSoFar).toBe(2);
    });
  });

  describe('Function & Recursion Visualisation', () => {
    it('tracks function activation frames, arguments, and return values', () => {
      const code = `
        function add(a, b) {
          return a + b;
        }
        let res = add(10, 20);
      `;
      const session = createExecutionSession(code);

      const returnStep = session.timeline.findIndex(e => e.type === 'function_return');
      expect(returnStep).toBeGreaterThan(-1);

      const returnState = adaptExecutionVisualState(session, returnStep);
      expect(returnState.activeFunction).not.toBeNull();
      expect(returnState.activeFunction?.functionName).toBe('add');
      expect(returnState.activeFunction?.isReturning).toBe(true);
      expect(returnState.activeFunction?.returnValue).toBe(30);
    });

    it('detects recursive call trees and builds hierarchical relationship', () => {
      const code = `
        function countdown(n) {
          if (n <= 0) return 0;
          return countdown(n - 1);
        }
        countdown(2);
      `;
      const session = createExecutionSession(code);
      const finalState = adaptExecutionVisualState(session, session.totalSteps - 1);

      expect(finalState.isRecursive).toBe(true);
      expect(finalState.recursionTree.length).toBeGreaterThanOrEqual(3);
      expect(finalState.recursionTree[0].functionName).toBe('countdown');
      expect(finalState.recursionTree[1].parentId).toBe(finalState.recursionTree[0].id);
    });
  });

  describe('Memory & Reference Visualisation (Pointer Aliasing)', () => {
    it('visualizes heap allocations, shared references, and in-place property mutations', () => {
      const code = `
        let student = { name: "Avi", marks: [85, 92] };
        let mirror = student;
        mirror.marks[0] = 95;
      `;
      const session = createExecutionSession(code);

      // Find property/element mutation step
      const mutateStep = session.timeline.findIndex(e => e.type === 'element_change');
      expect(mutateStep).toBeGreaterThan(-1);

      const mutateState = adaptExecutionVisualState(session, mutateStep);

      // Verify shared references point to the same heap object
      const studentRef = mutateState.references.find(r => r.fromVariable === 'student');
      const mirrorRef = mutateState.references.find(r => r.fromVariable === 'mirror');

      expect(studentRef).toBeDefined();
      expect(mirrorRef).toBeDefined();
      expect(studentRef?.toHeapId).toBe(mirrorRef?.toHeapId);
      expect(studentRef?.isShared).toBe(true);
      expect(mirrorRef?.isShared).toBe(true);

      // Verify heap mutation detection
      const mutatedHeapId = mutateState.currentEvent?.heapId;
      expect(mutatedHeapId).toBeDefined();
      const entity = mutateState.heapEntities[mutatedHeapId!];
      expect(entity).toBeDefined();
      expect(entity.isMutatedAtCurrentStep).toBe(true);
      expect(entity.mutatedKey).toBe(0);
      expect(entity.oldValue).toBe(85);
      expect(entity.newValue).toBe(95);
    });
  });

  describe('Unified Execution Map & Playback Sync', () => {
    it('generates execution map nodes and synchronizes bidirectional seeking', () => {
      const code = `
        let a = 1;
        let b = 2;
        let c = a + b;
      `;
      const session = createExecutionSession(code);

      const step1State = adaptExecutionVisualState(session, 1);
      const step3State = adaptExecutionVisualState(session, 3);
      const stepBackState = adaptExecutionVisualState(session, 1);

      expect(step1State.executionMap.nodes.length).toBeGreaterThan(0);
      expect(step1State.stepIndex).toBe(1);
      expect(step3State.stepIndex).toBe(3);

      // Backward stepping restores identical state without mutation
      expect(stepBackState.stepIndex).toBe(1);
      expect(stepBackState.variables.length).toBe(step1State.variables.length);
    });

    it('memoizes visual state calculations for performance', () => {
      const code = `let x = 10; x = 20;`;
      const session = createExecutionSession(code);

      const firstCall = adaptExecutionVisualState(session, 1);
      const secondCall = adaptExecutionVisualState(session, 1);

      // Same object reference returned from cache
      expect(firstCall).toBe(secondCall);
    });
  });
});
