/**
 * CodeFlow — Unit Tests for Deterministic Local Explanation Service
 * 
 * Verifies that the local explanation service produces 100% deterministic,
 * telemetry-grounded explanations across all question types and edge cases
 * without requiring network requests or external API keys.
 */

import { describe, it, expect } from 'vitest';
import { generateLocalExplanation } from '../../src/services/localExplanationService.js';
import { AdapterInput } from '../../src/services/aiContextAdapter.js';
import { ExecutionSession } from '../../src/engine/session/ExecutionSession.js';
import { ExecutionEvent, ExecutionSnapshot, ExecutionResult, StackFrameSnapshot } from '../../src/engine/index.js';
import { SerializableError } from '../../src/engine/types/error.js';

function mockEvent(partial: Partial<ExecutionEvent> & { type: ExecutionEvent['type']; description: string }): ExecutionEvent {
  return {
    id: `evt-${partial.index ?? 0}`,
    index: partial.index ?? 0,
    location: { line: 1, column: 0 },
    environmentId: null,
    callFrameId: null,
    timestamp: partial.timestamp ?? Date.now(),
    ...partial
  };
}

function mockSnapshot(partial: Partial<ExecutionSnapshot> = {}): ExecutionSnapshot {
  return {
    stepIndex: partial.stepIndex ?? 0,
    event: partial.event ?? mockEvent({ type: 'program_start', description: 'Start' }),
    location: { line: 1, column: 0 },
    environments: {},
    activeEnvironmentId: 'env-0',
    callStack: [],
    heap: {},
    consoleOutput: [],
    status: 'running',
    ...partial
  };
}

function mockSession(source: string, events: ExecutionEvent[], success = true, error?: SerializableError): ExecutionSession {
  const result: ExecutionResult = {
    success,
    result: undefined,
    stdout: [],
    instructionCount: events.length,
    error,
    environmentSummary: {},
    heapSummary: {},
    timeline: events,
    snapshots: events.map((e, idx) => mockSnapshot({ stepIndex: idx, event: e }))
  };
  return new ExecutionSession(source, result);
}

describe('Deterministic Local Explanation Service', () => {
  // =========================================================================
  // 1. Unexecuted Code State (0 Steps)
  // =========================================================================
  describe('Unexecuted Code Handling', () => {
    it('returns guidance to execute code when totalSteps is 0', () => {
      const input: AdapterInput = {
        sourceCode: 'let a = 10;',
        totalSteps: 0,
        currentStep: 0
      };

      const explanation = generateLocalExplanation('step', undefined, input);
      expect(explanation.directExplanation).toContain('No code execution has been recorded yet');
      expect(explanation.reasoningSteps).toContain('Click the Execute button in the top toolbar to parse and run the program.');
      expect(explanation.jsConcept).toBe('Program Execution Lifecycle');
    });

    it('returns guidance when input is empty or session is null', () => {
      const explanation = generateLocalExplanation('step');
      expect(explanation.directExplanation).toContain('No code execution has been recorded yet');
    });
  });

  // =========================================================================
  // 2. Explain Step (All Event Types)
  // =========================================================================
  describe('explainStep', () => {
    it('explains program_start event', () => {
      const input: AdapterInput = {
        sourceCode: 'let a = 1;',
        totalSteps: 3,
        currentStep: 0,
        currentEvent: mockEvent({
          index: 0,
          type: 'program_start',
          description: 'Program execution started',
          location: { line: 1, column: 0 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Program execution began at line 1');
      expect(res.jsConcept).toBe('Global Execution Context');
      expect(res.reasoningSteps).toContain('The program has 3 total recorded execution steps.');
    });

    it('explains program_complete event', () => {
      const input: AdapterInput = {
        sourceCode: 'let a = 1;',
        totalSteps: 3,
        currentStep: 2,
        currentEvent: mockEvent({
          index: 2,
          type: 'program_complete',
          description: 'Program execution completed',
          location: { line: 1, column: 10 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Program execution finished successfully at line 1');
      expect(res.jsConcept).toBe('Program Termination');
    });

    it('explains variable_declare event', () => {
      const input: AdapterInput = {
        sourceCode: 'let count;',
        totalSteps: 2,
        currentStep: 0,
        currentEvent: mockEvent({
          index: 0,
          type: 'variable_declare',
          variable: 'count',
          description: 'Declared variable count',
          location: { line: 1, column: 0 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Declared variable "count" at line 1');
      expect(res.jsConcept).toBe('Variable Declaration & Hoisting');
      expect(res.reasoningSteps[0]).toContain('Encountered declaration keyword for "count"');
    });

    it('explains variable_init event', () => {
      const input: AdapterInput = {
        sourceCode: 'const score = 100;',
        totalSteps: 2,
        currentStep: 1,
        currentEvent: mockEvent({
          index: 1,
          type: 'variable_init',
          variable: 'score',
          value: 100,
          description: 'Initialized score = 100',
          location: { line: 1, column: 6 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Initialized variable "score" with value 100 at line 1');
      expect(res.jsConcept).toBe('Variable Initialization');
    });

    it('explains variable_reassign event', () => {
      const input: AdapterInput = {
        sourceCode: 'let x = 1;\nx = 2;',
        totalSteps: 4,
        currentStep: 2,
        currentEvent: mockEvent({
          index: 2,
          type: 'variable_reassign',
          variable: 'x',
          oldValue: 1,
          value: 2,
          description: 'Reassigned x from 1 to 2',
          location: { line: 2, column: 0 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Reassigned variable "x" from 1 to 2 at line 2');
      expect(res.jsConcept).toBe('Variable Reassignment & Mutation');
      expect(res.reasoningSteps).toContain('Updated binding value to 2.');
    });

    it('explains condition_evaluate with truthy value', () => {
      const input: AdapterInput = {
        sourceCode: 'if (true) {}',
        totalSteps: 3,
        currentStep: 1,
        currentEvent: mockEvent({
          index: 1,
          type: 'condition_evaluate',
          value: true,
          description: 'Condition evaluated to true',
          location: { line: 1, column: 4 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Evaluated conditional expression at line 1 to true (truthy)');
      expect(res.jsConcept).toBe('Boolean Coercion & Truthiness');
      expect(res.reasoningSteps).toContain('Execution will proceed into the consequent (if) branch.');
    });

    it('explains condition_evaluate with falsy value (0)', () => {
      const input: AdapterInput = {
        sourceCode: 'if (0) {}',
        totalSteps: 3,
        currentStep: 1,
        currentEvent: mockEvent({
          index: 1,
          type: 'condition_evaluate',
          value: 0,
          description: 'Condition evaluated to 0',
          location: { line: 1, column: 4 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Evaluated conditional expression at line 1 to 0 (falsy)');
      expect(res.reasoningSteps).toContain('Execution will skip the consequent branch and proceed to the alternate (else) branch or next statement.');
    });

    it('explains branch_enter event', () => {
      const input: AdapterInput = {
        sourceCode: 'if (x) { doSomething(); }',
        totalSteps: 4,
        currentStep: 2,
        currentEvent: mockEvent({
          index: 2,
          type: 'branch_enter',
          value: 'consequent',
          description: 'Entered consequent branch',
          location: { line: 1, column: 7 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Entered branch at line 1');
      expect(res.jsConcept).toBe('Control Flow Branching');
    });

    it('explains loop_iteration event', () => {
      const input: AdapterInput = {
        sourceCode: 'for (let i = 0; i < 3; i++) {}',
        totalSteps: 10,
        currentStep: 3,
        currentEvent: mockEvent({
          index: 3,
          type: 'loop_iteration',
          value: 2,
          description: 'Loop iteration 2',
          location: { line: 1, column: 0 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Started a new loop iteration at line 1');
      expect(res.jsConcept).toBe('Iteration & Loop Invariant');
    });

    it('explains function_call event', () => {
      const stack: StackFrameSnapshot[] = [
        { frameId: 'f0', functionName: 'global', callLocation: null, environmentId: 'env-0' },
        { frameId: 'f1', functionName: 'greet', callLocation: { line: 1, column: 0 }, environmentId: 'env-1' }
      ];

      const input: AdapterInput = {
        sourceCode: 'greet("CodeFlow");',
        totalSteps: 4,
        currentStep: 1,
        currentEvent: mockEvent({
          index: 1,
          type: 'function_call',
          description: 'Called greet("CodeFlow")',
          location: { line: 1, column: 0 }
        }),
        currentSnapshot: mockSnapshot({
          stepIndex: 1,
          callStack: stack
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Called function greet() at line 1');
      expect(res.jsConcept).toBe('Function Call & Execution Context');
    });

    it('explains function_return event', () => {
      const input: AdapterInput = {
        sourceCode: 'function add() { return 42; }',
        totalSteps: 4,
        currentStep: 2,
        currentEvent: mockEvent({
          index: 2,
          type: 'function_return',
          value: 42,
          description: 'Returned 42 from add()',
          location: { line: 1, column: 17 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Function returned 42 at line 1');
      expect(res.jsConcept).toBe('Function Return & Stack Unwinding');
    });

    it('explains console_output event', () => {
      const input: AdapterInput = {
        sourceCode: 'console.log("Hello World");',
        totalSteps: 3,
        currentStep: 1,
        currentEvent: mockEvent({
          index: 1,
          type: 'console_output',
          value: ['Hello World'],
          description: 'Logged: Hello World',
          location: { line: 1, column: 0 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Logged output to console at line 1');
      expect(res.jsConcept).toBe('Console Output Stream');
    });

    it('explains runtime_error event', () => {
      const input: AdapterInput = {
        sourceCode: 'foo();',
        totalSteps: 2,
        currentStep: 1,
        currentEvent: mockEvent({
          index: 1,
          type: 'runtime_error',
          description: 'ReferenceError: foo is not defined',
          location: { line: 1, column: 0 }
        })
      };

      const res = generateLocalExplanation('step', undefined, input);
      expect(res.directExplanation).toContain('Runtime error occurred at line 1: ReferenceError: foo is not defined');
      expect(res.jsConcept).toBe('Runtime Exception');
    });
  });

  // =========================================================================
  // 3. Explain Variable Mutations & Scopes
  // =========================================================================
  describe('explainVariable', () => {
    it('explains variable mutation when present on current event', () => {
      const input: AdapterInput = {
        sourceCode: 'let val = 50;\nval = 100;',
        totalSteps: 3,
        currentStep: 2,
        currentEvent: mockEvent({
          index: 2,
          type: 'variable_reassign',
          variable: 'val',
          oldValue: 50,
          value: 100,
          description: 'val reassigned to 100',
          location: { line: 2, column: 0 }
        })
      };

      const res = generateLocalExplanation('variable', undefined, input);
      expect(res.directExplanation).toContain('Variable "val" was reassigned from 50 to 100 at line 2');
      expect(res.reasoningSteps).toContain('Previous value was 50.');
      expect(res.reasoningSteps).toContain('Assigned new evaluated value: 100.');
    });

    it('scans timeline backwards to find most recent variable mutation', () => {
      const events: ExecutionEvent[] = [
        mockEvent({
          index: 0,
          type: 'variable_init',
          variable: 'a',
          value: 10,
          description: 'a = 10',
          location: { line: 1, column: 0 }
        }),
        mockEvent({
          index: 1,
          type: 'console_output',
          value: [10],
          description: 'console.log',
          location: { line: 2, column: 0 }
        })
      ];

      const session = mockSession('let a = 10;\nconsole.log(a);', events);

      const input: AdapterInput = {
        sourceCode: session.source,
        session,
        totalSteps: 2,
        currentStep: 1, // On console.log step, no variable on current event
        currentEvent: session.timeline[1]
      };

      const res = generateLocalExplanation('variable', undefined, input);
      expect(res.directExplanation).toContain('Variable "a" was initialized with 10 at line 2');
      expect(res.connectionToExecution).toContain('Variable: a = 10');
    });

    it('provides clear fallback when no variables have mutated', () => {
      const events: ExecutionEvent[] = [
        mockEvent({
          index: 0,
          type: 'console_output',
          value: ['no vars'],
          description: 'log',
          location: { line: 1, column: 0 }
        })
      ];

      const session = mockSession('console.log("no vars");', events);

      const input: AdapterInput = {
        sourceCode: session.source,
        session,
        totalSteps: 1,
        currentStep: 0,
        currentEvent: session.timeline[0]
      };

      const res = generateLocalExplanation('variable', undefined, input);
      expect(res.directExplanation).toContain('No variable mutations have occurred at or before step 1');
      expect(res.jsConcept).toBe('Lexical Environment Scope');
    });
  });

  // =========================================================================
  // 4. Explain Branching & Conditions
  // =========================================================================
  describe('explainBranch', () => {
    it('evaluates condition_evaluate and truthiness coercion', () => {
      const input: AdapterInput = {
        sourceCode: 'if (items.length) {}',
        totalSteps: 3,
        currentStep: 1,
        currentEvent: mockEvent({
          index: 1,
          type: 'condition_evaluate',
          value: 3,
          description: 'Condition evaluated: 3',
          location: { line: 1, column: 4 }
        })
      };

      const res = generateLocalExplanation('branch', undefined, input);
      expect(res.directExplanation).toContain('The condition at line 1 evaluated to 3 (truthy)');
      expect(res.directExplanation).toContain('entered the consequent (if) branch');
      expect(res.reasoningSteps).toContain('In JavaScript truthiness semantics, 3 coerces to true.');
      expect(res.jsConcept).toBe('Truthiness & Boolean Coercion');
    });

    it('explains falsy condition and alternate branch path', () => {
      const input: AdapterInput = {
        sourceCode: 'if ("") { } else { }',
        totalSteps: 3,
        currentStep: 1,
        currentEvent: mockEvent({
          index: 1,
          type: 'condition_evaluate',
          value: '',
          description: 'Condition evaluated: ""',
          location: { line: 1, column: 4 }
        })
      };

      const res = generateLocalExplanation('branch', undefined, input);
      expect(res.directExplanation).toContain('The condition at line 1 evaluated to "" (falsy)');
      expect(res.directExplanation).toContain('skipped to the alternate (else) branch');
      expect(res.reasoningSteps).toContain('In JavaScript truthiness semantics, "" coerces to false.');
    });

    it('provides clear fallback for linear execution without branches', () => {
      const events: ExecutionEvent[] = [
        mockEvent({ index: 0, type: 'variable_init', variable: 'a', value: 1, description: 'a = 1', location: { line: 1, column: 0 } }),
        mockEvent({ index: 1, type: 'variable_init', variable: 'b', value: 2, description: 'b = 2', location: { line: 2, column: 0 } })
      ];

      const session = mockSession('let a = 1;\nlet b = 2;', events);

      const input: AdapterInput = {
        sourceCode: session.source,
        session,
        totalSteps: 2,
        currentStep: 1,
        currentEvent: session.timeline[1]
      };

      const res = generateLocalExplanation('branch', undefined, input);
      expect(res.directExplanation).toContain('No conditional branching has occurred at or before step 2');
      expect(res.jsConcept).toBe('Linear vs. Conditional Execution');
    });
  });

  // =========================================================================
  // 5. Explain Function Calls & Call Stack
  // =========================================================================
  describe('explainFunction', () => {
    it('explains active stack frame with caller context', () => {
      const callStack: StackFrameSnapshot[] = [
        { frameId: 'f0', functionName: 'global', callLocation: null, environmentId: 'env-0' },
        { frameId: 'f1', functionName: 'foo', callLocation: { line: 2, column: 0 }, environmentId: 'env-foo' },
        { frameId: 'f2', functionName: 'bar', callLocation: { line: 1, column: 17 }, environmentId: 'env-bar' }
      ];

      const input: AdapterInput = {
        sourceCode: 'function foo() { bar(); }\nfoo();',
        totalSteps: 5,
        currentStep: 3,
        currentSnapshot: mockSnapshot({
          stepIndex: 3,
          callStack
        })
      };

      const res = generateLocalExplanation('function', undefined, input);
      expect(res.directExplanation).toContain('Function bar() is active on the call stack');
      expect(res.directExplanation).toContain('called from foo()');
      expect(res.directExplanation).toContain('Stack depth is 3');
      expect(res.connectionToExecution).toContain('Call Stack: global() -> foo() -> bar()');
    });

    it('explains top-level execution when no function frames are active', () => {
      const callStack: StackFrameSnapshot[] = [
        { frameId: 'f0', functionName: 'global', callLocation: null, environmentId: 'env-0' }
      ];

      const input: AdapterInput = {
        sourceCode: 'let a = 1;',
        totalSteps: 1,
        currentStep: 0,
        currentSnapshot: mockSnapshot({
          stepIndex: 0,
          callStack
        })
      };

      const res = generateLocalExplanation('function', undefined, input);
      expect(res.directExplanation).toContain('Currently executing in the top-level Global Execution Context at line 1');
      expect(res.jsConcept).toBe('Global Execution Context');
    });
  });

  // =========================================================================
  // 6. Explain Errors & Clean Execution
  // =========================================================================
  describe('explainError', () => {
    it('diagnoses ReferenceError with cause and line number', () => {
      const input: AdapterInput = {
        sourceCode: 'console.log(missingVar);',
        totalSteps: 1,
        currentStep: 0,
        error: {
          name: 'ReferenceError',
          category: 'RUNTIME_REFERENCE',
          message: 'missingVar is not defined',
          location: { line: 1, column: 12 }
        }
      };

      const res = generateLocalExplanation('error', undefined, input);
      expect(res.directExplanation).toContain('ReferenceError: missingVar is not defined at line 1');
      expect(res.directExplanation).toContain('A ReferenceError occurs when code attempts to access a variable identifier that does not exist');
      expect(res.jsConcept).toBe('ReferenceError & Lexical Scoping');
    });

    it('diagnoses TypeError with cause and line number', () => {
      const input: AdapterInput = {
        sourceCode: 'let num = 42;\nnum();',
        totalSteps: 2,
        currentStep: 1,
        error: {
          name: 'TypeError',
          category: 'RUNTIME_TYPE',
          message: 'num is not a function',
          location: { line: 2, column: 0 }
        }
      };

      const res = generateLocalExplanation('error', undefined, input);
      expect(res.directExplanation).toContain('TypeError: num is not a function at line 2');
      expect(res.directExplanation).toContain('A TypeError occurs when an operation is performed on a value of an incompatible type');
      expect(res.jsConcept).toBe('TypeError & Value Operations');
    });

    it('confirms clean execution when 0 errors exist', () => {
      const input: AdapterInput = {
        sourceCode: 'let x = 10;',
        totalSteps: 2,
        currentStep: 1
      };

      const res = generateLocalExplanation('error', undefined, input);
      expect(res.directExplanation).toContain('No runtime errors have been recorded in this execution');
      expect(res.connectionToExecution).toContain('Execution Status: Clean (0 errors recorded across 2 steps).');
      expect(res.jsConcept).toBe('Clean Execution & Error Prevention');
    });
  });

  // =========================================================================
  // 7. Explain Program Summary
  // =========================================================================
  describe('explainSummary', () => {
    it('aggregates end-to-end telemetry into comprehensive pedagogical summary', () => {
      const events: ExecutionEvent[] = [
        mockEvent({ index: 0, type: 'program_start', description: 'Start', location: { line: 1, column: 0 } }),
        mockEvent({ index: 1, type: 'variable_init', variable: 'a', value: 1, description: 'a = 1', location: { line: 1, column: 0 } }),
        mockEvent({ index: 2, type: 'variable_init', variable: 'b', value: 2, description: 'b = 2', location: { line: 2, column: 0 } }),
        mockEvent({ index: 3, type: 'condition_evaluate', value: true, description: 'a < b', location: { line: 3, column: 4 } }),
        mockEvent({ index: 4, type: 'console_output', value: ['yes'], description: 'yes', location: { line: 3, column: 13 } })
      ];

      const session = mockSession('let a = 1;\nlet b = 2;\nif (a < b) { console.log("yes"); }', events);

      const input: AdapterInput = {
        sourceCode: session.source,
        session,
        totalSteps: 5
      };

      const res = generateLocalExplanation('summary', undefined, input);
      expect(res.directExplanation).toContain('Program executed 5 discrete steps');
      expect(res.reasoningSteps).toContain('Variables declared/initialized: 2; reassignments: 0.');
      expect(res.reasoningSteps).toContain('Conditional branches evaluated: 1.');
      expect(res.reasoningSteps).toContain('Console messages produced: 1.');
      expect(res.reasoningSteps).toContain('Execution finished normally without runtime exceptions.');
      expect(res.connectionToExecution).toContain('Summary: 5 steps | 2 variables | 0 calls | Status: completed.');
    });
  });

  // =========================================================================
  // 8. Intent Matching on Custom Inquiries
  // =========================================================================
  describe('Intent Matching for Free-Form Questions', () => {
    const sampleInput: AdapterInput = {
      sourceCode: 'let x = 1;',
      totalSteps: 2,
      currentStep: 0,
      currentEvent: mockEvent({
        index: 0,
        type: 'variable_init',
        variable: 'x',
        value: 1,
        description: 'x = 1',
        location: { line: 1, column: 0 }
      })
    };

    it('routes error-related questions to explainError', () => {
      const res = generateLocalExplanation('custom', 'Why did this fail with an error?', sampleInput);
      expect(res.jsConcept).toBe('Clean Execution & Error Prevention');
    });

    it('routes variable-related questions to explainVariable', () => {
      const res = generateLocalExplanation('custom', 'What value was assigned to the variable?', sampleInput);
      expect(res.directExplanation).toContain('Variable "x" was initialized with 1 at line 1');
    });

    it('routes branch-related questions to explainBranch', () => {
      const res = generateLocalExplanation('custom', 'Which branch or condition was evaluated?', sampleInput);
      expect(res.jsConcept).toBe('Linear vs. Conditional Execution');
    });

    it('routes function-related questions to explainFunction', () => {
      const res = generateLocalExplanation('custom', 'What is on the call stack right now?', sampleInput);
      expect(res.jsConcept).toBe('Global Execution Context');
    });

    it('routes summary-related questions to explainSummary', () => {
      const session = mockSession('let x = 1;', [sampleInput.currentEvent!]);
      const sessionInput: AdapterInput = {
        sourceCode: session.source,
        session,
        totalSteps: 1
      };
      const res = generateLocalExplanation('custom', 'Give me an overview summary of the program', sessionInput);
      expect(res.jsConcept).toBe('End-to-End Program State Evolution');
    });

    it('falls back to explainStep for general questions', () => {
      const res = generateLocalExplanation('custom', 'What is happening right here?', sampleInput);
      expect(res.jsConcept).toBe('Variable Initialization');
    });
  });
});
