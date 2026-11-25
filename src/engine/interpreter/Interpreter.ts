/**
 * CodeFlow — Main Interpreter Orchestrator
 * 
 * Coordinates parsing, lexical environment initialization, simulated heap memory,
 * safety guards, AST evaluation, and structured execution telemetry.
 */

import { DEFAULT_RESOURCE_LIMITS, ExecutionResult, InterpreterOptions, ResourceLimits } from '../types/options.js';
import { Heap } from '../memory/Heap.js';
import { CallStack } from '../runtime/CallStack.js';
import { ConsoleCapture } from '../runtime/ConsoleCapture.js';
import { Environment, resetEnvironmentCounter } from '../environment/Environment.js';
import { Evaluator } from '../runtime/Evaluator.js';
import { parseProgram } from '../parser/parse.js';
import { InterpreterError } from '../errors/InterpreterError.js';
import { RuntimeValue, V_UNDEFINED } from '../types/values.js';
import { ExecutionEventRecorder } from '../recorder/ExecutionEventRecorder.js';
import { ExecutionEvent } from '../types/events.js';
import { ExecutionSnapshot } from '../types/snapshot.js';

export class Interpreter {
  private readonly limits: ResourceLimits;
  private heap: Heap;
  private callStack: CallStack;
  private consoleCapture: ConsoleCapture;
  private globalEnv: Environment;
  private evaluator: Evaluator;
  private recorder?: ExecutionEventRecorder;
  private executionResult: ExecutionResult | null = null;

  constructor(options?: InterpreterOptions) {
    this.limits = {
      ...DEFAULT_RESOURCE_LIMITS,
      ...options?.limits
    };

    resetEnvironmentCounter();
    this.heap = new Heap(this.limits);
    this.callStack = new CallStack(this.limits.maxCallStackDepth);
    this.consoleCapture = new ConsoleCapture(this.limits);
    this.globalEnv = new Environment('global', 'global', null);

    if (options?.recording) {
      this.recorder = new ExecutionEventRecorder(
        this.heap,
        this.callStack,
        this.consoleCapture,
        this.limits
      );
    }

    this.evaluator = new Evaluator(
      this.heap,
      this.callStack,
      this.consoleCapture,
      this.limits,
      this.recorder
    );

    this.setupGlobals(options?.initialGlobalBindings);
  }

  private setupGlobals(initialBindings?: Record<string, RuntimeValue>): void {
    // Define standard JS global symbols
    this.globalEnv.defineGlobal('undefined', V_UNDEFINED, true);

    // Set up console object on the heap
    const consoleRef = this.heap.allocateObject();
    this.globalEnv.defineGlobal('console', consoleRef, true);

    if (initialBindings) {
      for (const [key, value] of Object.entries(initialBindings)) {
        this.globalEnv.defineGlobal(key, value, false);
      }
    }
  }

  /**
   * Executes JavaScript source code deterministically under configured resource limits.
   */
  public execute(source: string): ExecutionResult {
    try {
      // Stage 1: Parse and validate AST
      const { ast } = parseProgram(source, this.limits);

      // Stage 2: Evaluate AST
      const rawResult = this.evaluator.evaluate(ast, this.globalEnv);

      // Stage 3: Construct structured success result
      this.executionResult = {
        success: true,
        result: this.heap.serializeValue(rawResult as RuntimeValue),
        stdout: this.consoleCapture.getLogs(),
        instructionCount: this.evaluator.instructionCount,
        environmentSummary: this.globalEnv.toSummary(),
        heapSummary: this.heap.toSummary(),
        timeline: this.recorder?.getTimeline(),
        snapshots: this.recorder?.getSnapshots()
      };

      return this.executionResult;
    } catch (err: unknown) {
      const serializableError = (err instanceof InterpreterError)
        ? err.toSerializable()
        : {
            name: (err as any)?.name || 'Error',
            category: 'RUNTIME_GENERAL' as const,
            message: String((err as any)?.message || err),
            location: null
          };

      if (this.recorder) {
        this.recorder.recordError(serializableError, serializableError.location, this.globalEnv);
      }

      this.executionResult = {
        success: false,
        result: undefined,
        stdout: this.consoleCapture.getLogs(),
        instructionCount: this.evaluator.instructionCount,
        error: serializableError,
        environmentSummary: this.globalEnv.toSummary(),
        heapSummary: this.heap.toSummary(),
        timeline: this.recorder?.getTimeline(),
        snapshots: this.recorder?.getSnapshots()
      };

      return this.executionResult;
    }
  }

  public getExecutionResult(): ExecutionResult | null {
    return this.executionResult;
  }

  public getTimeline(): ExecutionEvent[] | undefined {
    return this.recorder?.getTimeline();
  }

  public getSnapshots(): ExecutionSnapshot[] | undefined {
    return this.recorder?.getSnapshots();
  }

  public getGlobalEnvironment(): Environment {
    return this.globalEnv;
  }

  public getHeap(): Heap {
    return this.heap;
  }

  public getConsoleLogs() {
    return this.consoleCapture.getLogs();
  }

  public getInstructionCount(): number {
    return this.evaluator.instructionCount;
  }
}
