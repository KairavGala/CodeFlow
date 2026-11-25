import { describe, it, expect } from 'vitest';
import { EXAMPLE_PROGRAMS } from '../../src/examples/examplePrograms.js';
import { executeRecorded, ExecutionSession } from '../../src/engine/index.js';

describe('All Built-in Example Programs (End-to-End Engine Verification)', () => {
  it('has exactly 8 curated educational example programs', () => {
    expect(EXAMPLE_PROGRAMS.length).toBe(8);
  });

  for (const example of EXAMPLE_PROGRAMS) {
    it(`executes "${example.title}" (${example.id}) without engine panic or unhandled exceptions`, () => {
      const result = executeRecorded(example.code);

      // Verify that result is returned
      expect(result).toBeDefined();
      expect(result.instructionCount).toBeGreaterThan(0);
      expect(result.timeline).toBeDefined();
      expect(result.timeline!.length).toBeGreaterThan(0);
      expect(result.snapshots).toBeDefined();
      expect(result.snapshots!.length).toBeGreaterThan(0);

      // Verify session creation and navigation
      const session = new ExecutionSession(example.code, result);
      expect(session.totalSteps).toBe(result.snapshots!.length);

      // Step 0 must have valid snapshot
      const firstSnap = session.getSnapshot(0);
      expect(firstSnap).toBeDefined();
      expect(firstSnap?.stepIndex).toBe(0);

      // Final step must have valid snapshot
      const lastSnap = session.getSnapshot(session.totalSteps - 1);
      expect(lastSnap).toBeDefined();

      if (example.id === 'tdz' || example.id === 'tdz-error') {
        // TDZ example is designed to trigger ReferenceError
        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
        expect(result.error?.name).toBe('RuntimeReferenceError');
      } else {
        expect(result.success).toBe(true);
      }
    });
  }
});
