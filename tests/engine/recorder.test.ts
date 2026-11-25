/**
 * CodeFlow — Execution Event Recorder & Snapshot Fidelity Tests
 * 
 * Verifies timeline event sequencing, taxonomy completeness, lexical environment tracking,
 * heap mutation records, snapshot immutability, and circular reference handling.
 */

import { describe, it, expect } from 'vitest';
import { executeRecorded } from '../../src/engine/index.js';

describe('ExecutionEventRecorder & Snapshot Fidelity', () => {
  it('records program_start and program_complete events', () => {
    const res = executeRecorded('let x = 1;');
    expect(res.success).toBe(true);
    expect(res.timeline).toBeDefined();
    expect(res.snapshots).toBeDefined();

    const timeline = res.timeline!;
    expect(timeline.length).toBeGreaterThanOrEqual(3);
    expect(timeline[0].type).toBe('program_start');
    expect(timeline[timeline.length - 1].type).toBe('program_complete');
  });

  it('records variable declaration and initialization with location data', () => {
    const res = executeRecorded('let message = "hello";');
    const timeline = res.timeline!;

    const declareEvent = timeline.find(e => e.type === 'variable_declare' && e.variable === 'message');
    expect(declareEvent).toBeDefined();
    expect(declareEvent?.location).not.toBeNull();
    expect(declareEvent?.location?.line).toBe(1);

    const initEvent = timeline.find(e => e.type === 'variable_init' && e.variable === 'message');
    expect(initEvent).toBeDefined();
    expect(initEvent?.value).toBe('hello');
  });

  it('records variable reassignment with oldValue and value', () => {
    const res = executeRecorded(`
      let counter = 10;
      counter = 20;
    `);
    const timeline = res.timeline!;

    const reassignEvent = timeline.find(e => e.type === 'variable_reassign' && e.variable === 'counter');
    expect(reassignEvent).toBeDefined();
    expect(reassignEvent?.oldValue).toBe(10);
    expect(reassignEvent?.value).toBe(20);
  });

  it('records condition evaluations and branch enter for if/else', () => {
    const res = executeRecorded(`
      let score = 85;
      if (score >= 80) {
        let status = "pass";
      } else {
        let status = "fail";
      }
    `);
    const timeline = res.timeline!;

    const condEvent = timeline.find(e => e.type === 'condition_evaluate');
    expect(condEvent).toBeDefined();
    expect(condEvent?.value).toBe(true);

    const branchEvent = timeline.find(e => e.type === 'branch_enter');
    expect(branchEvent).toBeDefined();
    expect(branchEvent?.description).toContain('if branch');
  });

  it('records loop iterations with iteration count', () => {
    const res = executeRecorded(`
      let sum = 0;
      for (let i = 0; i < 3; i = i + 1) {
        sum = sum + i;
      }
    `);
    const timeline = res.timeline!;

    const iterations = timeline.filter(e => e.type === 'loop_iteration');
    expect(iterations.length).toBe(3);
    expect(iterations[0].value).toBe(1);
    expect(iterations[1].value).toBe(2);
    expect(iterations[2].value).toBe(3);
  });

  it('records function call, scope entry, scope exit, and return', () => {
    const res = executeRecorded(`
      function add(a, b) {
        return a + b;
      }
      let result = add(2, 3);
    `);
    const timeline = res.timeline!;

    const callEvent = timeline.find(e => e.type === 'function_call');
    expect(callEvent).toBeDefined();
    expect(callEvent?.variable).toBe('add');
    expect(callEvent?.value).toEqual([2, 3]);

    const scopeEnter = timeline.find(e => e.type === 'scope_enter');
    expect(scopeEnter).toBeDefined();

    const returnEvent = timeline.find(e => e.type === 'function_return');
    expect(returnEvent).toBeDefined();
    expect(returnEvent?.value).toBe(5);

    const scopeExit = timeline.find(e => e.type === 'scope_exit');
    expect(scopeExit).toBeDefined();
  });

  it('records heap object allocation and property mutations', () => {
    const res = executeRecorded(`
      let user = { name: "Alice", age: 25 };
      user.age = 26;
      user.city = "Wonderland";
    `);
    const timeline = res.timeline!;

    const allocEvent = timeline.find(e => e.type === 'heap_allocate');
    expect(allocEvent).toBeDefined();
    expect(allocEvent?.value).toBe('object');

    const propChanges = timeline.filter(e => e.type === 'property_change');
    expect(propChanges.length).toBeGreaterThanOrEqual(1);

    const ageChange = propChanges.find(e => e.key === 'age');
    expect(ageChange).toBeDefined();
    expect(ageChange?.oldValue).toBe(25);
    expect(ageChange?.value).toBe(26);
  });

  it('records heap array allocation and element mutations', () => {
    const res = executeRecorded(`
      let list = [10, 20];
      list[1] = 99;
      list[2] = 30;
    `);
    const timeline = res.timeline!;

    const allocEvent = timeline.find(e => e.type === 'heap_allocate');
    expect(allocEvent).toBeDefined();
    expect(allocEvent?.value).toBe('array');

    const elemChange = timeline.find(e => e.type === 'element_change');
    expect(elemChange).toBeDefined();
    expect(elemChange?.key).toBe(1);
    expect(elemChange?.oldValue).toBe(20);
    expect(elemChange?.value).toBe(99);
  });

  it('records console_output events with arguments', () => {
    const res = executeRecorded(`
      let a = 42;
      console.log("Answer:", a);
    `);
    const timeline = res.timeline!;

    const consoleEvent = timeline.find(e => e.type === 'console_output');
    expect(consoleEvent).toBeDefined();
    expect(consoleEvent?.description).toContain('Answer: 42');
    expect(consoleEvent?.value).toEqual(['Answer:', '42']);
  });

  it('guarantees snapshot immutability across subsequent runtime mutations', () => {
    const res = executeRecorded(`
      let obj = { count: 1 };
      obj.count = 2;
      obj.count = 3;
    `);
    const snapshots = res.snapshots!;
    expect(snapshots.length).toBeGreaterThan(3);

    // Find snapshot after first allocation
    const afterAlloc = snapshots.find(s => s.event.type === 'variable_init' && s.event.variable === 'obj');
    expect(afterAlloc).toBeDefined();

    // Verify heap state inside that historical snapshot
    const objRef = afterAlloc!.environments[afterAlloc!.activeEnvironmentId].bindings['obj'].value;
    const heapId = objRef.__ref;
    expect(afterAlloc!.heap[heapId].properties.count).toBe(1);

    // Later snapshot
    const finalSnap = snapshots[snapshots.length - 1];
    expect(finalSnap.heap[heapId].properties.count).toBe(3);

    // Crucial immutability test: historical snapshot must STILL have count === 1
    expect(afterAlloc!.heap[heapId].properties.count).toBe(1);
  });

  it('safely snapshots pointer aliasing where two variables share the same heap object', () => {
    const res = executeRecorded(`
      let original = { x: 100 };
      let alias = original;
      alias.x = 200;
    `);
    const finalSnap = res.snapshots![res.snapshots!.length - 1];
    const env = finalSnap.environments[finalSnap.activeEnvironmentId];

    const ref1 = env.bindings['original'].value;
    const ref2 = env.bindings['alias'].value;

    expect(ref1.__ref).toBe(ref2.__ref);
    expect(finalSnap.heap[ref1.__ref].properties.x).toBe(200);
  });

  it('safely serializes circular object references without crashing or stack overflow', () => {
    const res = executeRecorded(`
      let a = {};
      let b = {};
      a.self = a;
      a.neighbor = b;
      b.neighbor = a;
    `);
    expect(res.success).toBe(true);
    const finalSnap = res.snapshots![res.snapshots!.length - 1];
    expect(finalSnap).toBeDefined();

    // Should have serialized cleanly without circular recursion throw
    const env = finalSnap.environments[finalSnap.activeEnvironmentId];
    const aRef = env.bindings['a'].value;
    expect(aRef.__ref).toBeDefined();
    expect(finalSnap.heap[aRef.__ref]).toBeDefined();
  });

  it('captures runtime_error event and snapshot upon unhandled exception', () => {
    const res = executeRecorded(`
      let x = 10;
      x(); // TypeError
    `);
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
    expect(res.timeline).toBeDefined();

    const lastEvent = res.timeline![res.timeline!.length - 1];
    expect(lastEvent.type).toBe('runtime_error');
    expect(lastEvent.description).toContain('is not a function');

    const lastSnapshot = res.snapshots![res.snapshots!.length - 1];
    expect(lastSnapshot.status).toBe('error');
    expect(lastSnapshot.error?.category).toBe('RUNTIME_TYPE');
  });
});
