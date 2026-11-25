import { describe, it, expect } from 'vitest';
import { executeRecorded, ExecutionSession, WorkerBridge } from '../../src/engine/index.js';
import { formatWorkerError } from '../../src/engine/worker/WorkerBridge.js';

const FAILING_PROGRAM = `let student = {
  name: "Avi",
  marks: [85, 92, 78],
  total: 0
};

let mirror = student;

function calculateTotal(marks) {
  let sum = 0;

  for (let i = 0; i < marks.length; i++) {
    sum = sum + marks[i];
  }

  return sum;
}

student.total = calculateTotal(student.marks);

let average = student.total / student.marks.length;

if (average >= 80) {
  console.log("Excellent performance!");
} else {
  console.log("Keep practising!");
}

mirror.marks[0] = 95;

console.log("Student:", student.name);
console.log("Total:", student.total);
console.log("Average:", average);
console.log("Updated marks:", student.marks);
console.log("Same reference:", student === mirror);`;

describe('Regression Verification: Original Failing Program', () => {
  it('executes the full program deterministically and produces exact expected console logs', () => {
    const result = executeRecorded(FAILING_PROGRAM);

    expect(result.success).toBe(true);
    expect(result.error).toBeUndefined();

    // Verify console output
    const rawLogs = result.stdout.map(l => l.raw);
    expect(rawLogs).toEqual([
      'Excellent performance!',
      'Student: Avi',
      'Total: 255',
      'Average: 85',
      'Updated marks: [ 95, 92, 78 ]',
      'Same reference: true'
    ]);

    // Verify timeline and snapshots recorded
    expect(result.timeline).toBeDefined();
    expect(result.snapshots).toBeDefined();
    expect(result.timeline!.length).toBeGreaterThan(20);
    expect(result.snapshots!.length).toBe(result.timeline!.length);

    // Verify session
    const session = new ExecutionSession(FAILING_PROGRAM, result);
    expect(session.totalSteps).toBe(result.snapshots!.length);
    const lastSnap = session.getSnapshot(session.totalSteps - 1);
    expect(lastSnap).toBeDefined();

    // Verify heap mutation: mirror.marks[0] = 95 mutated student.marks
    const heapObj = Object.values(lastSnap!.heap).find(
      h => h.type === 'object' && h.properties.name === 'Avi'
    );
    expect(heapObj).toBeDefined();
    expect(heapObj!.properties.total).toBe(255);
  });

  it('executes successfully via WorkerBridge asynchronous pipeline', async () => {
    const bridge = new WorkerBridge({ defaultTimeoutMs: 3000 });
    const result = await bridge.execute(FAILING_PROGRAM, { recording: true });

    expect(result.success).toBe(true);
    expect(result.stdout.map(l => l.raw)).toEqual([
      'Excellent performance!',
      'Student: Avi',
      'Total: 255',
      'Average: 85',
      'Updated marks: [ 95, 92, 78 ]',
      'Same reference: true'
    ]);

    bridge.dispose();
  });

  it('formats worker ErrorEvent into informative diagnostics instead of [object Event]', () => {
    // 1. Generic DOM Event with type='error' (the exact case that produced [object Event])
    const genericEvent = { type: 'error' };
    const formattedGeneric = formatWorkerError(genericEvent);
    expect(formattedGeneric).not.toContain('[object Event]');
    expect(formattedGeneric).toContain('Worker failed to load or initialize');

    // 2. ErrorEvent with message and location
    const errorEvent = {
      type: 'error',
      message: 'Failed to fetch script',
      filename: 'http://localhost:5173/assets/execution.worker.js',
      lineno: 10,
      colno: 5
    };
    const formattedErrorEvent = formatWorkerError(errorEvent);
    expect(formattedErrorEvent).toBe('Failed to fetch script at execution.worker.js:10:5');

    // 3. Error instance
    const errObj = new Error('SyntaxError in worker');
    expect(formatWorkerError(errObj)).toBe('SyntaxError in worker');

    // 4. Null / undefined fallback
    expect(formatWorkerError(null)).toBe('Unknown worker error occurred.');
  });
});
