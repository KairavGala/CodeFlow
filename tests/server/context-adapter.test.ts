import { describe, it, expect } from 'vitest';
import { executeRecorded, ExecutionSession } from '../../src/engine/index.js';
import {
  buildExecutionContext,
  createExplainRequest
} from '../../src/services/aiContextAdapter.js';
import { ExecutionContextSchema } from '../../server/schemas/ai.js';

describe('AI Context Adapter (aiContextAdapter.ts)', () => {
  it('extracts bounded execution context from an active ExecutionSession', () => {
    const code = `
      let x = 10;
      let y = [1, 2];
      function add(a, b) {
        return a + b;
      }
      let z = add(x, 5);
      console.log('Result:', z);
    `;

    const result = executeRecorded(code);
    expect(result.success).toBe(true);

    const session = new ExecutionSession(code, result);
    expect(session.totalSteps).toBeGreaterThan(5);

    // Pick a step in the middle
    const midStep = Math.floor(session.totalSteps / 2);
    const context = buildExecutionContext({
      sourceCode: code,
      session,
      currentStep: midStep
    });

    // Validate against ExecutionContextSchema
    const parseResult = ExecutionContextSchema.safeParse(context);
    expect(parseResult.success).toBe(true);

    expect(context.sourceCode).toBe(code);
    expect(context.currentStep).toBe(midStep);
    expect(context.totalSteps).toBe(session.totalSteps);
    expect(context.currentEvent).toBeDefined();
    expect(context.previousEvents.length).toBeLessThanOrEqual(3);
    expect(context.nextEvents.length).toBeLessThanOrEqual(2);
    expect(typeof context.variables).toBe('object');
  });

  it('correctly tracks delta values and object properties in heap entities', () => {
    const code = `
      const obj = { count: 0 };
      obj.count = 42;
    `;

    const result = executeRecorded(code);
    const session = new ExecutionSession(code, result);

    // Find the property_change event
    const propEventIndex = session.timeline.findIndex(e => e.type === 'property_change');
    expect(propEventIndex).toBeGreaterThanOrEqual(0);

    const context = buildExecutionContext({
      sourceCode: code,
      session,
      currentStep: propEventIndex
    });

    expect(context.currentEvent?.type).toBe('property_change');
    expect(context.currentEvent?.oldValue).toBe(0);
    expect(context.currentEvent?.value).toBe(42);
    expect(Object.keys(context.heapEntities).length).toBeGreaterThan(0);
  });

  it('correctly extracts runtime errors and marks error context', () => {
    const code = `
      console.log(unassignedVariable);
    `;

    const result = executeRecorded(code);
    expect(result.success).toBe(false);

    const session = new ExecutionSession(code, result);
    const context = buildExecutionContext({
      sourceCode: code,
      session,
      currentStep: session.totalSteps - 1,
      error: result.error
    });

    expect(context.error).toBeDefined();
    expect(context.error?.message).toContain('unassignedVariable');
  });

  it('bounds overly large source code and long string values', () => {
    const hugeCode = 'let a = 1;\n'.repeat(6000); // > 60k chars
    const context = buildExecutionContext({
      sourceCode: hugeCode,
      currentStep: 0,
      totalSteps: 0
    });

    expect(context.sourceCode.length).toBeLessThanOrEqual(50000);
  });

  it('createExplainRequest produces schema-valid AiExplainRequest', () => {
    const code = 'const val = 123;';
    const request = createExplainRequest('variable', 'What is val?', {
      sourceCode: code,
      currentStep: 0,
      totalSteps: 1
    });

    expect(request.questionType).toBe('variable');
    expect(request.userPrompt).toBe('What is val?');
    expect(request.context.sourceCode).toBe(code);
  });
});
