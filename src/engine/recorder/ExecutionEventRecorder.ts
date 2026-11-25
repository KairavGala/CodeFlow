/**
 * CodeFlow — Execution Event Recorder
 * 
 * Intercepts interpreter runtime operations and records chronological
 * execution events and immutable state snapshots.
 */

import { ExecutionEvent, ExecutionEventType } from '../types/events.js';
import { ExecutionSnapshot, ExecutionStatus } from '../types/snapshot.js';
import { Environment } from '../environment/Environment.js';
import { CallStack } from '../runtime/CallStack.js';
import { Heap } from '../memory/Heap.js';
import { ConsoleCapture } from '../runtime/ConsoleCapture.js';
import { DEFAULT_RESOURCE_LIMITS, ResourceLimits } from '../types/options.js';
import { ResourceLimitError } from '../errors/InterpreterError.js';
import { SourcePosition } from '../types/ast.js';
import { SerializableError } from '../types/error.js';
import { createSnapshot, createSnapshotCache, serializeRuntimeValue, SnapshotCache } from './snapshotSerializer.js';
import { RuntimeValue } from '../types/values.js';

export class ExecutionEventRecorder {
  private timeline: ExecutionEvent[] = [];
  private snapshots: ExecutionSnapshot[] = [];
  private nextEventIndex = 0;
  private readonly limits: ResourceLimits;
  private readonly heap: Heap;
  private readonly callStack: CallStack;
  private readonly consoleCapture: ConsoleCapture;
  private readonly snapshotCache: SnapshotCache = createSnapshotCache();

  constructor(
    heap: Heap,
    callStack: CallStack,
    consoleCapture: ConsoleCapture,
    limits?: Partial<ResourceLimits>
  ) {
    this.heap = heap;
    this.callStack = callStack;
    this.consoleCapture = consoleCapture;
    this.limits = {
      ...DEFAULT_RESOURCE_LIMITS,
      ...limits
    };
  }

  public getTimeline(): ExecutionEvent[] {
    return this.timeline;
  }

  public getSnapshots(): ExecutionSnapshot[] {
    return this.snapshots;
  }

  public record(
    type: ExecutionEventType,
    description: string,
    params: {
      location: SourcePosition | null;
      activeEnv: Environment;
      environmentId?: string | null;
      callFrameId?: string | null;
      variable?: string;
      heapId?: string;
      key?: string | number;
      oldValue?: any;
      value?: any;
      status?: ExecutionStatus;
      error?: SerializableError;
    }
  ): ExecutionEvent {
    if (this.timeline.length >= this.limits.maxEvents) {
      throw new ResourceLimitError(
        'maxEvents',
        this.limits.maxEvents,
        'Maximum recorded execution events limit exceeded.',
        params.location
      );
    }

    const index = this.nextEventIndex++;
    const currentFrame = this.callStack.current();
    const callFrameId = params.callFrameId ?? (currentFrame ? `frame-${this.callStack.depth() - 1}` : null);

    const event: ExecutionEvent = {
      id: `evt-${index}`,
      index,
      type,
      location: params.location,
      environmentId: params.environmentId ?? params.activeEnv.id,
      callFrameId,
      variable: params.variable,
      heapId: params.heapId,
      key: params.key,
      oldValue: params.oldValue,
      value: params.value,
      description,
      timestamp: Date.now()
    };

    this.timeline.push(event);

    // Capture snapshot for this step
    if (this.snapshots.length < this.limits.maxSnapshots) {
      const snapshot = createSnapshot({
        stepIndex: index,
        event,
        location: params.location,
        activeEnv: params.activeEnv,
        callStack: this.callStack,
        heap: this.heap,
        consoleCapture: this.consoleCapture,
        status: params.status ?? 'running',
        error: params.error,
        cache: this.snapshotCache
      });
      this.snapshots.push(snapshot);
    }

    return event;
  }

  // --- Specialized Event Helpers ---

  public recordProgramStart(loc: SourcePosition | null, env: Environment): void {
    this.record('program_start', 'Program execution started.', {
      location: loc,
      activeEnv: env
    });
  }

  public recordProgramComplete(result: any, loc: SourcePosition | null, env: Environment): void {
    this.record('program_complete', 'Program execution completed.', {
      location: loc,
      activeEnv: env,
      value: result,
      status: 'completed'
    });
  }

  public recordVariableDeclare(name: string, kind: string, loc: SourcePosition | null, env: Environment): void {
    this.record('variable_declare', `Declared variable '${name}' (${kind}).`, {
      location: loc,
      activeEnv: env,
      variable: name
    });
  }

  public recordVariableInit(name: string, val: RuntimeValue, loc: SourcePosition | null, env: Environment): void {
    const serializedVal = serializeRuntimeValue(val);
    this.record('variable_init', `Initialized variable '${name}' with value ${JSON.stringify(serializedVal)}.`, {
      location: loc,
      activeEnv: env,
      variable: name,
      value: serializedVal
    });
  }

  public recordVariableReassign(
    name: string,
    oldVal: RuntimeValue,
    newVal: RuntimeValue,
    loc: SourcePosition | null,
    env: Environment
  ): void {
    const serializedOld = serializeRuntimeValue(oldVal);
    const serializedNew = serializeRuntimeValue(newVal);
    this.record('variable_reassign', `Reassigned variable '${name}' to ${JSON.stringify(serializedNew)}.`, {
      location: loc,
      activeEnv: env,
      variable: name,
      oldValue: serializedOld,
      value: serializedNew
    });
  }

  public recordExpression(exprType: string, val: RuntimeValue, loc: SourcePosition | null, env: Environment): void {
    const serialized = serializeRuntimeValue(val);
    this.record('expression_evaluate', `Evaluated ${exprType}: ${JSON.stringify(serialized)}.`, {
      location: loc,
      activeEnv: env,
      value: serialized
    });
  }

  public recordCondition(condition: boolean, loc: SourcePosition | null, env: Environment): void {
    this.record('condition_evaluate', `Condition evaluated to ${condition}.`, {
      location: loc,
      activeEnv: env,
      value: condition
    });
  }

  public recordBranch(branch: 'if' | 'else_if' | 'else', loc: SourcePosition | null, env: Environment): void {
    this.record('branch_enter', `Entered ${branch} branch.`, {
      location: loc,
      activeEnv: env
    });
  }

  public recordLoopIteration(loopType: 'while' | 'for', iteration: number, loc: SourcePosition | null, env: Environment): void {
    this.record('loop_iteration', `Started ${loopType} loop iteration #${iteration}.`, {
      location: loc,
      activeEnv: env,
      value: iteration
    });
  }

  public recordFunctionCall(name: string, args: RuntimeValue[], loc: SourcePosition | null, env: Environment): void {
    const serializedArgs = args.map(a => serializeRuntimeValue(a));
    this.record('function_call', `Called function '${name}' with arguments (${serializedArgs.map(a => JSON.stringify(a)).join(', ')}).`, {
      location: loc,
      activeEnv: env,
      variable: name,
      value: serializedArgs
    });
  }

  public recordFunctionReturn(name: string, returnVal: RuntimeValue, loc: SourcePosition | null, env: Environment): void {
    const serializedReturn = serializeRuntimeValue(returnVal);
    this.record('function_return', `Function '${name}' returned ${JSON.stringify(serializedReturn)}.`, {
      location: loc,
      activeEnv: env,
      value: serializedReturn
    });
  }

  public recordScopeEnter(scopeName: string, loc: SourcePosition | null, env: Environment): void {
    this.record('scope_enter', `Entered ${scopeName} scope.`, {
      location: loc,
      activeEnv: env
    });
  }

  public recordScopeExit(scopeName: string, loc: SourcePosition | null, env: Environment): void {
    this.record('scope_exit', `Exited ${scopeName} scope.`, {
      location: loc,
      activeEnv: env
    });
  }

  public recordHeapAllocate(heapId: string, kind: 'object' | 'array', loc: SourcePosition | null, env: Environment): void {
    this.record('heap_allocate', `Allocated new ${kind} on heap [${heapId}].`, {
      location: loc,
      activeEnv: env,
      heapId,
      value: kind
    });
  }

  public recordPropertyChange(
    heapId: string,
    property: string,
    oldVal: RuntimeValue | undefined,
    newVal: RuntimeValue,
    loc: SourcePosition | null,
    env: Environment
  ): void {
    const serializedOld = serializeRuntimeValue(oldVal);
    const serializedNew = serializeRuntimeValue(newVal);
    this.record('property_change', `Updated property '${property}' on [${heapId}] to ${JSON.stringify(serializedNew)}.`, {
      location: loc,
      activeEnv: env,
      heapId,
      key: property,
      oldValue: serializedOld,
      value: serializedNew
    });
  }

  public recordElementChange(
    heapId: string,
    index: number,
    oldVal: RuntimeValue | undefined,
    newVal: RuntimeValue,
    loc: SourcePosition | null,
    env: Environment
  ): void {
    const serializedOld = serializeRuntimeValue(oldVal);
    const serializedNew = serializeRuntimeValue(newVal);
    this.record('element_change', `Updated array element at index [${index}] on [${heapId}] to ${JSON.stringify(serializedNew)}.`, {
      location: loc,
      activeEnv: env,
      heapId,
      key: index,
      oldValue: serializedOld,
      value: serializedNew
    });
  }

  public recordConsoleOutput(raw: string, args: any[], loc: SourcePosition | null, env: Environment): void {
    this.record('console_output', `Console output: ${raw}`, {
      location: loc,
      activeEnv: env,
      value: args
    });
  }

  public recordError(error: SerializableError, loc: SourcePosition | null, env: Environment): void {
    this.record('runtime_error', `Runtime error: ${error.message}`, {
      location: loc,
      activeEnv: env,
      status: 'error',
      error
    });
  }
}
