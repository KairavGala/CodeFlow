/**
 * CodeFlow — Web Worker Execution & Cancellation Tests
 * 
 * Verifies asynchronous execution dispatch, timeout abort protection,
 * cancellation, error serialization, and message boundary safety.
 */

import { describe, it, expect } from 'vitest';
import {
  WorkerBridge,
  createExecutionSessionAsync,
  ResourceLimitError
} from '../../src/engine/index.js';

describe('Web Worker Execution Subsystem', () => {
  it('executes user code asynchronously via WorkerBridge and returns recorded result', async () => {
    const bridge = new WorkerBridge();

    const code = `
      let x = 10;
      let y = 20;
      let sum = x + y;
      console.log("Sum is:", sum);
    `;

    const result = await bridge.execute(code, { recording: true });
    expect(result.success).toBe(true);
    expect(result.timeline).toBeDefined();
    expect(result.timeline!.length).toBeGreaterThan(0);
    expect(result.snapshots).toBeDefined();
    expect(result.snapshots!.length).toBeGreaterThan(0);
    expect(result.stdout.length).toBe(1);
    expect(result.stdout[0].raw).toBe('Sum is: 30');

    bridge.dispose();
  });

  it('serializes runtime and syntax errors cleanly across worker boundary', async () => {
    const bridge = new WorkerBridge();

    // 1. Reference error
    const refResult = await bridge.execute('let a = missingVar;');
    expect(refResult.success).toBe(false);
    expect(refResult.error).toBeDefined();
    expect(refResult.error?.message).toContain('missingVar is not defined');
    expect(refResult.error?.category).toBe('RUNTIME_REFERENCE');

    // 2. Syntax/Unsupported error
    const syntaxResult = await bridge.execute('class UnsupportedClass {}');
    expect(syntaxResult.success).toBe(false);
    expect(syntaxResult.error).toBeDefined();
    expect(syntaxResult.error?.message).toContain('Classes are not supported');
    expect(syntaxResult.error?.category).toBe('UNSUPPORTED');

    bridge.dispose();
  });

  it('cancels active execution when cancel() is invoked', async () => {
    const bridge = new WorkerBridge();

    const slowCode = `
      let count = 0;
      for (let i = 0; i < 5000; i = i + 1) {
        count = count + 1;
      }
    `;

    const execPromise = bridge.execute(slowCode);
    bridge.cancel();

    await expect(execPromise).rejects.toThrow('Execution was cancelled.');
    bridge.dispose();
  });

  it('enforces execution timeout limit and rejects with ResourceLimitError', async () => {
    // Test worker bridge timeout when worker exceeds deadline
    let terminated = false;
    const timeoutBridge = new WorkerBridge({
      workerFactory: () => ({
        postMessage: () => {
          // Never respond, simulating an unresponsive or infinite background worker
        },
        terminate: () => {
          terminated = true;
        }
      }),
      defaultTimeoutMs: 25
    });

    await expect(
      timeoutBridge.execute('let infinite = true;')
    ).rejects.toThrow(ResourceLimitError);

    expect(terminated).toBe(true);
    timeoutBridge.dispose();
  });

  it('creates an interactive ExecutionSession asynchronously via createExecutionSessionAsync', async () => {
    const code = `
      let items = [1, 2, 3];
      items.push(4);
    `;

    const session = await createExecutionSessionAsync(code);
    expect(session.totalSteps).toBeGreaterThan(3);
    expect(session.getSourceCode()).toBe(code);

    const firstSnap = session.getSnapshot(0);
    expect(firstSnap).not.toBeNull();

    const lastSnap = session.getSnapshot(session.totalSteps - 1);
    expect(lastSnap).not.toBeNull();

    session.dispose();
  });
});
