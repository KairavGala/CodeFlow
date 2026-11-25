/**
 * CodeFlow — Worker Lifecycle & Production Regression Tests
 * 
 * Verifies Worker initialization, variable assignment, functions & loops,
 * heap object/array mutations, recorded snapshots/events, error formatting,
 * disposal lifecycle, and production worker asset bundle emission.
 */

import { describe, it, expect } from 'vitest';
import { WorkerBridge, formatWorkerError } from '../../src/engine/worker/WorkerBridge.js';
import fs from 'fs';
import path from 'path';

describe('Worker Lifecycle & Regression Verification', () => {
  // 1. Worker initializes successfully
  it('Worker initializes and responds to execution requests', async () => {
    const bridge = new WorkerBridge();
    const result = await bridge.execute('let initialized = true;');
    expect(result.success).toBe(true);
    bridge.dispose();
  });

  // 2. Simple variable-assignment program executes
  it('executes simple variable-assignment programs via worker', async () => {
    const bridge = new WorkerBridge();
    const result = await bridge.execute(`
      let a = 10;
      let b = 20;
      let sum = a + b;
    `, { recording: true });

    expect(result.success).toBe(true);
    expect(result.environmentSummary.sum.value).toBe(30);
    expect(result.timeline!.length).toBeGreaterThan(0);
    bridge.dispose();
  });

  // 3. A function and loop execute
  it('executes functions and loops via worker', async () => {
    const bridge = new WorkerBridge();
    const result = await bridge.execute(`
      function computeFactorial(n) {
        let res = 1;
        for (let i = 1; i <= n; i++) {
          res = res * i;
        }
        return res;
      }
      let fact5 = computeFactorial(5);
    `, { recording: true });

    expect(result.success).toBe(true);
    expect(result.environmentSummary.fact5.value).toBe(120);
    bridge.dispose();
  });

  // 4. Object and array mutations execute
  it('executes object and array mutations via worker', async () => {
    const bridge = new WorkerBridge();
    const result = await bridge.execute(`
      let user = { name: "Alice", scores: [10, 20] };
      user.name = "Bob";
      user.scores[0] = 99;
    `, { recording: true });

    expect(result.success).toBe(true);
    // Find user heap object
    const userObj = Object.values(result.heapSummary).find(
      (h: any) => h.type === 'object' && h.properties.name === 'Bob'
    );
    expect(userObj).toBeDefined();

    // Find scores array
    const scoresArr = Object.values(result.heapSummary).find(
      (h: any) => h.type === 'array' && h.elements && h.elements[0] === 99
    );
    expect(scoresArr).toBeDefined();
    bridge.dispose();
  });

  // 5. Recorded snapshots and events are returned
  it('returns chronological execution timeline and point-in-time snapshots', async () => {
    const bridge = new WorkerBridge();
    const result = await bridge.execute(`
      let count = 0;
      count = count + 1;
      count = count + 2;
    `, { recording: true });

    expect(result.timeline).toBeDefined();
    expect(result.snapshots).toBeDefined();
    expect(result.timeline!.length).toBe(result.snapshots!.length);
    expect(result.timeline!.length).toBeGreaterThan(3);

    // Verify snapshots have environment records and active location
    const lastSnap = result.snapshots![result.snapshots!.length - 1];
    expect(lastSnap.environments).toBeDefined();
    expect(lastSnap.activeEnvironmentId).toBeDefined();
    bridge.dispose();
  });

  // 6. Worker errors produce meaningful diagnostics (no [object Event])
  it('formats worker errors into meaningful diagnostics rather than [object Event]', () => {
    // Generic error event
    const domError = { type: 'error' };
    const formatted = formatWorkerError(domError);
    expect(formatted).not.toContain('[object Event]');
    expect(formatted).toContain('Worker failed to load or initialize');

    // Error event with filename and line
    const detailedError = {
      type: 'error',
      message: 'Script error',
      filename: '/assets/execution.worker.js',
      lineno: 42,
      colno: 12
    };
    expect(formatWorkerError(detailedError)).toBe('Script error at execution.worker.js:42:12');
  });

  // 7. Worker disposal works
  it('cleans up resources and rejects pending executions upon dispose()', async () => {
    const bridge = new WorkerBridge();
    const pendingPromise = bridge.execute(`
      let x = 0;
      for (let i = 0; i < 1000; i++) {
        x += i;
      }
    `);

    bridge.dispose();
    await expect(pendingPromise).rejects.toThrow('WorkerBridge was disposed.');
  });

  // 8. Production worker asset loading works
  it('emits a valid, non-empty execution worker bundle in dist/assets', () => {
    const distAssetsDir = path.resolve(process.cwd(), 'dist/assets');
    expect(fs.existsSync(distAssetsDir)).toBe(true);

    const files = fs.readdirSync(distAssetsDir);
    const workerFile = files.find(f => f.startsWith('execution.worker-') && f.endsWith('.js'));

    expect(workerFile).toBeDefined();
    const workerContent = fs.readFileSync(path.join(distAssetsDir, workerFile!), 'utf8');

    // Verify it is a valid JavaScript file, not base64 video/mp2t
    expect(workerContent.length).toBeGreaterThan(100000); // ~348 kB
    expect(workerContent).not.toContain('data:video/mp2t');
    expect(workerContent).toContain('addEventListener("message"');
    expect(workerContent).toContain('postMessage');
  });
});
