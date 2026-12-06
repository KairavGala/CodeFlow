/**
 * CodeFlow — Deterministic Local Explanation Service
 * 
 * Provides instant, offline, deterministic pedagogical explanations grounded
 * in recorded runtime telemetry (ExecutionSession, timeline events, and snapshots).
 * Requires zero network requests, zero API keys, and operates 100% offline.
 */

import { AdapterInput, QuestionType } from './aiContextAdapter.js';
import { AiExplainResponse } from '../../server/schemas/ai.js';
import { ExecutionEvent } from '../engine/index.js';
import { formatTelemetryText } from '../utils/formatTelemetry.js';

/**
 * Formats a value safely for human-readable pedagogical display.
 */
function formatValue(val: any): string {
  if (val === undefined) return 'undefined';
  if (val === null) return 'null';
  if (typeof val === 'string') return `"${val}"`;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) {
    const items = val.slice(0, 5).map(formatValue).join(', ');
    return val.length > 5 ? `[${items}, … (+${val.length - 5} more)]` : `[${items}]`;
  }
  if (typeof val === 'object') {
    if (typeof val.__ref === 'string') {
      return `@${val.__ref}`;
    }
    try {
      const keys = Object.keys(val);
      if (keys.length === 0) return '{}';
      const preview = keys.slice(0, 4).map(k => `${k}: ${formatValue(val[k])}`).join(', ');
      return keys.length > 4 ? `{ ${preview}, … }` : `{ ${preview} }`;
    } catch {
      return '[Object]';
    }
  }
  return String(val);
}

/**
 * Generates an explanation for an unexecuted state.
 */
function explainNoExecution(): AiExplainResponse {
  return {
    directExplanation: 'No code execution has been recorded yet. The AST interpreter needs to run your code to capture runtime events and memory snapshots.',
    reasoningSteps: [
      'Write or paste JavaScript in the editor panel.',
      'Click the Execute button in the top toolbar to parse and run the program.',
      'CodeFlow will record every variable binding, call stack frame, and branch decision.',
      'Once executed, click any Quick Action to inspect real runtime telemetry at any step.'
    ],
    connectionToExecution: 'Execution state: Not started (0 steps recorded).',
    jsConcept: 'Program Execution Lifecycle',
    takeaway: 'JavaScript code must be parsed, compiled into an AST, and interpreted to create runtime state.'
  };
}

/**
 * Explains the current execution step.
 */
function explainStep(input: AdapterInput): AiExplainResponse {
  const { session, currentStep = 0, totalSteps = input.session?.totalSteps ?? 0, currentSnapshot } = input;
  const currentEvent = input.currentEvent || (session?.timeline ? session.timeline[currentStep] : null);

  if (totalSteps === 0 || !currentEvent) {
    return explainNoExecution();
  }

  const stepNumber = currentStep + 1;
  const line = currentEvent.location?.line ?? currentSnapshot?.location?.line ?? 'unknown';
  const eventType = currentEvent.type;

  // Retrieve previous event for context
  const prevEvent = currentStep > 0 && session?.timeline ? session.timeline[currentStep - 1] : null;
  const nextEvent = session?.timeline && currentStep < session.timeline.length - 1 ? session.timeline[currentStep + 1] : null;

  let directExplanation = '';
  let jsConcept = 'JavaScript AST Execution';
  let takeaway = 'Every statement in JavaScript progresses through discrete evaluation phases.';
  const reasoningSteps: string[] = [];

  switch (eventType) {
    case 'program_start':
      directExplanation = `Program execution began at line ${line}. The global lexical environment was created.`;
      jsConcept = 'Global Execution Context';
      takeaway = 'The global execution context is the base environment created before any code runs.';
      reasoningSteps.push(
        `Interpreter initialized at Line ${line}.`,
        'Allocated the top-level global lexical scope.',
        `The program has ${totalSteps} total recorded execution steps.`
      );
      break;

    case 'program_complete':
      directExplanation = `Program execution finished successfully at line ${line} after ${totalSteps} steps.`;
      jsConcept = 'Program Termination';
      takeaway = 'When the call stack empties and no further statements remain, synchronous execution terminates.';
      reasoningSteps.push(
        `Final execution step reached at Line ${line}.`,
        `All ${totalSteps} execution events were evaluated without unhandled exceptions.`,
        'All temporary function stack frames have been popped from the call stack.'
      );
      break;

    case 'variable_declare': {
      const varName = currentEvent.variable || 'variable';
      directExplanation = `Declared variable "${varName}" at line ${line}. Space has been allocated in the active lexical environment.`;
      jsConcept = 'Variable Declaration & Hoisting';
      takeaway = 'Declaration reserves an identifier name in scope before evaluation assigns a value.';
      reasoningSteps.push(
        `Encountered declaration keyword for "${varName}" at Line ${line}.`,
        'Binding created in the current lexical environment.',
        'At this declaration step, the variable holds undefined (or is in the Temporal Dead Zone for let/const).'
      );
      break;
    }

    case 'variable_init': {
      const varName = currentEvent.variable || 'variable';
      const valStr = formatValue(currentEvent.value);
      directExplanation = `Initialized variable "${varName}" with value ${valStr} at line ${line}.`;
      jsConcept = 'Variable Initialization';
      takeaway = 'Initialization binds the initial evaluated expression result to the declared identifier.';
      reasoningSteps.push(
        `Evaluated the initialization expression at Line ${line}.`,
        `Assigned the resulting value ${valStr} to "${varName}".`,
        'The variable is now fully initialized and accessible in current and descendant scopes.'
      );
      break;
    }

    case 'variable_reassign': {
      const varName = currentEvent.variable || 'variable';
      const oldStr = formatValue(currentEvent.oldValue);
      const newStr = formatValue(currentEvent.value);
      directExplanation = `Reassigned variable "${varName}" from ${oldStr} to ${newStr} at line ${line}.`;
      jsConcept = 'Variable Reassignment & Mutation';
      takeaway = 'Reassignment updates the binding in the lexical environment while keeping the identifier.';
      reasoningSteps.push(
        `Evaluated right-hand side expression at Line ${line}.`,
        `Retrieved current value of "${varName}" (${oldStr}).`,
        `Updated binding value to ${newStr}.`
      );
      break;
    }

    case 'condition_evaluate': {
      const isTruthy = Boolean(currentEvent.value);
      const valStr = formatValue(currentEvent.value);
      directExplanation = `Evaluated conditional expression at line ${line} to ${valStr} (${isTruthy ? 'truthy' : 'falsy'}).`;
      jsConcept = 'Boolean Coercion & Truthiness';
      takeaway = 'JavaScript tests conditions using truthy and falsy coercion rules.';
      reasoningSteps.push(
        `Condition evaluated at Line ${line} produced: ${valStr}.`,
        `In JavaScript, ${valStr} coerces to ${isTruthy ? 'true' : 'false'}.`,
        isTruthy
          ? 'Execution will proceed into the consequent (if) branch.'
          : 'Execution will skip the consequent branch and proceed to the alternate (else) branch or next statement.'
      );
      break;
    }

    case 'branch_enter': {
      directExplanation = `Entered branch at line ${line}. The condition satisfied the branch criteria.`;
      jsConcept = 'Control Flow Branching';
      takeaway = 'Branches route execution path based on preceding condition evaluations.';
      reasoningSteps.push(
        `Control flow directed into the block starting at Line ${line}.`,
        'Previous condition evaluation was satisfied.',
        nextEvent ? `Next planned operation: ${formatTelemetryText(nextEvent.description)}.` : 'Executing statements inside the branch block.'
      );
      break;
    }

    case 'loop_iteration': {
      directExplanation = `Started a new loop iteration at line ${line}. The loop condition remains satisfied.`;
      jsConcept = 'Iteration & Loop Invariant';
      takeaway = 'Loops repeat their body as long as the continuation condition evaluates to truthy.';
      reasoningSteps.push(
        `Loop condition verified at Line ${line}.`,
        'Beginning execution of loop body statements.',
        'Iteration variables will update upon loop step progression.'
      );
      break;
    }

    case 'function_call': {
      const funcName = currentEvent.description.replace(/^(Call(ed)?\s+(function\s+)?)/i, '').replace(/\(.*\)$/, '').trim() || 'function';
      directExplanation = `Called function ${funcName}() at line ${line}. A new call stack frame and local lexical scope were created.`;
      jsConcept = 'Function Call & Execution Context';
      takeaway = 'Calling a function pushes a new frame onto the call stack and activates its parameter scope.';
      reasoningSteps.push(
        `Invocation expression evaluated at Line ${line}.`,
        `Pushed "${funcName}()" frame onto the call stack.`,
        'Created a fresh local environment for function parameters and local variables.'
      );
      break;
    }

    case 'function_return': {
      const retValStr = formatValue(currentEvent.value);
      directExplanation = `Function returned ${retValStr} at line ${line}. Its stack frame was popped.`;
      jsConcept = 'Function Return & Stack Unwinding';
      takeaway = 'Returning passes the evaluated value back to the caller and tears down the local frame.';
      reasoningSteps.push(
        `Return statement evaluated at Line ${line} with value ${retValStr}.`,
        'Popped function frame from the call stack.',
        'Restored previous caller execution context.'
      );
      break;
    }

    case 'console_output': {
      const outStr = currentEvent.description || 'log message';
      directExplanation = `Logged output to console at line ${line}: ${outStr}.`;
      jsConcept = 'Console Output Stream';
      takeaway = 'console.log sends serialized representations of values to the standard output buffer.';
      reasoningSteps.push(
        `Executed console call at Line ${line}.`,
        `Captured standard output stream: ${outStr}.`,
        'Console output buffer updated in snapshot.'
      );
      break;
    }

    case 'runtime_error': {
      directExplanation = `Runtime error occurred at line ${line}: ${currentEvent.description}.`;
      jsConcept = 'Runtime Exception';
      takeaway = 'Unhandled exceptions immediately halt normal control flow.';
      reasoningSteps.push(
        `Error raised at Line ${line}.`,
        `Exception details: ${currentEvent.description}.`,
        'Execution halted before subsequent statements could run.'
      );
      break;
    }

    default: {
      const cleanDesc = formatTelemetryText(currentEvent.description);
      directExplanation = `Executed step ${stepNumber} at line ${line}: ${cleanDesc}.`;
      jsConcept = 'Sequential Statement Evaluation';
      takeaway = 'JavaScript executes statements sequentially in single-threaded event-loop order.';
      reasoningSteps.push(
        `Evaluated AST node at Line ${line}.`,
        `Event: ${cleanDesc}.`,
        nextEvent ? `Next step will evaluate: ${formatTelemetryText(nextEvent.description)}.` : 'Step evaluation completed.'
      );
    }
  }

  const stackSummary = currentSnapshot?.callStack && currentSnapshot.callStack.length > 0
    ? currentSnapshot.callStack.map(f => `${f.functionName}()`).join(' -> ')
    : 'Global Scope';

  const connectionToExecution = `Step ${stepNumber}/${totalSteps} | Line ${line} | Event: ${eventType} | Call Stack: ${stackSummary}`;

  return {
    directExplanation,
    reasoningSteps,
    connectionToExecution,
    jsConcept,
    takeaway
  };
}

/**
 * Explains variable mutations and bindings.
 */
function explainVariable(input: AdapterInput): AiExplainResponse {
  const { session, currentStep = 0, totalSteps = input.session?.totalSteps ?? 0, currentSnapshot } = input;
  const currentEvent = input.currentEvent || (session?.timeline ? session.timeline[currentStep] : null);

  if (totalSteps === 0) {
    return explainNoExecution();
  }

  const stepNumber = currentStep + 1;
  const line = currentEvent?.location?.line ?? currentSnapshot?.location?.line ?? 'unknown';

  // 1. Identify target variable: check current event first
  let targetVar = currentEvent?.variable;
  let eventType = currentEvent?.type;
  let targetVal = currentEvent?.value;
  let targetOldVal = currentEvent?.oldValue;

  // 2. If current event has no variable, find the most recent variable event up to currentStep
  if (!targetVar && session?.timeline) {
    for (let i = currentStep; i >= 0; i--) {
      const evt = session.timeline[i];
      if (evt?.variable) {
        targetVar = evt.variable;
        eventType = evt.type;
        targetVal = evt.value;
        targetOldVal = evt.oldValue;
        break;
      }
    }
  }

  // 3. Fallback: inspect snapshot environment bindings
  if (!targetVar && currentSnapshot?.environments) {
    const activeEnv = currentSnapshot.environments[currentSnapshot.activeEnvironmentId];
    const bindingNames = activeEnv?.bindings ? Object.keys(activeEnv.bindings) : [];
    if (bindingNames.length > 0) {
      targetVar = bindingNames[bindingNames.length - 1];
      targetVal = activeEnv.bindings[targetVar]?.value;
    }
  }

  if (!targetVar) {
    return {
      directExplanation: `No variable mutations have occurred at or before step ${stepNumber}. Step forward to a line with variable declarations (let, const, var) or assignments.`,
      reasoningSteps: [
        `Inspected execution timeline up to step ${stepNumber}.`,
        'No variable declaration or assignment events found.',
        'Active scope does not currently have local variable bindings.'
      ],
      connectionToExecution: `Step ${stepNumber}/${totalSteps} at Line ${line}: No variable bindings detected.`,
      jsConcept: 'Lexical Environment Scope',
      takeaway: 'Variables only appear in runtime snapshots after their declaration statement is executed.'
    };
  }

  const valStr = formatValue(targetVal);
  const oldValStr = targetOldVal !== undefined ? formatValue(targetOldVal) : undefined;

  let directExplanation = '';
  let jsConcept = 'Variable State Mutation';
  let takeaway = 'Variables hold primitive values directly and object/array instances by heap reference.';
  const reasoningSteps: string[] = [];

  if (eventType === 'variable_reassign' && oldValStr !== undefined) {
    directExplanation = `Variable "${targetVar}" was reassigned from ${oldValStr} to ${valStr} at line ${line}.`;
    jsConcept = 'Variable Reassignment';
    takeaway = 'Reassigning a let or var variable replaces the stored value without changing its lexical scope.';
    reasoningSteps.push(
      `Located identifier "${targetVar}" in active lexical environment.`,
      `Previous value was ${oldValStr}.`,
      `Assigned new evaluated value: ${valStr}.`
    );
  } else if (eventType === 'variable_init' || eventType === 'variable_declare') {
    directExplanation = `Variable "${targetVar}" was initialized with ${valStr} at line ${line}.`;
    jsConcept = 'Variable Initialization';
    takeaway = 'Initialization transitions a variable from its uninitialized state to its first concrete value.';
    reasoningSteps.push(
      `Declaration for "${targetVar}" evaluated at Line ${line}.`,
      `Bound initial value ${valStr} to identifier "${targetVar}".`,
      'The variable is now accessible to all expressions in this scope.'
    );
  } else {
    directExplanation = `Variable "${targetVar}" currently holds ${valStr} at step ${stepNumber}.`;
    jsConcept = 'Variable State Inspection';
    takeaway = 'Snapshot state reflects the exact point-in-time value of each visible identifier.';
    reasoningSteps.push(
      `Retrieved binding for "${targetVar}" at step ${stepNumber}.`,
      `Current evaluated value: ${valStr}.`
    );
  }

  return {
    directExplanation,
    reasoningSteps,
    connectionToExecution: `Variable: ${targetVar} = ${valStr} at Step ${stepNumber} (Line ${line}).`,
    jsConcept,
    takeaway
  };
}

/**
 * Explains conditional checks and branching decisions.
 */
function explainBranch(input: AdapterInput): AiExplainResponse {
  const { session, currentStep = 0, totalSteps = input.session?.totalSteps ?? 0, currentSnapshot } = input;
  const currentEvent = input.currentEvent || (session?.timeline ? session.timeline[currentStep] : null);

  if (totalSteps === 0) {
    return explainNoExecution();
  }

  const stepNumber = currentStep + 1;
  const line = currentEvent?.location?.line ?? currentSnapshot?.location?.line ?? 'unknown';

  // Find condition or branch event at or near currentStep
  let branchEvt: ExecutionEvent | null = null;
  if (currentEvent?.type === 'condition_evaluate' || currentEvent?.type === 'branch_enter') {
    branchEvt = currentEvent;
  } else if (session?.timeline) {
    // Scan backward to find closest branch/condition event
    for (let i = currentStep; i >= 0; i--) {
      const evt = session.timeline[i];
      if (evt?.type === 'condition_evaluate' || evt?.type === 'branch_enter') {
        branchEvt = evt;
        break;
      }
    }
  }

  if (!branchEvt) {
    return {
      directExplanation: `No conditional branching has occurred at or before step ${stepNumber}. Step to an if-statement, ternary expression (? :), switch, or while/for loop to inspect condition evaluations.`,
      reasoningSteps: [
        `Inspected execution timeline up to step ${stepNumber}.`,
        'No condition_evaluate or branch_enter events detected.',
        'Execution is currently progressing linearly without conditional branching.'
      ],
      connectionToExecution: `Step ${stepNumber}/${totalSteps} at Line ${line}: Linear control flow (no branches evaluated).`,
      jsConcept: 'Linear vs. Conditional Execution',
      takeaway: 'Code without if/else, switch, or loop constructs executes sequentially from top to bottom.'
    };
  }

  const isCondition = branchEvt.type === 'condition_evaluate';
  const condVal = branchEvt.value;
  const isTruthy = Boolean(condVal);
  const condStr = formatValue(condVal);
  const branchLine = branchEvt.location?.line ?? line;

  const directExplanation = isCondition
    ? `The condition at line ${branchLine} evaluated to ${condStr} (${isTruthy ? 'truthy' : 'falsy'}). Execution ${isTruthy ? 'entered the consequent (if) branch' : 'skipped to the alternate (else) branch'}.`
    : `Entered branch at line ${branchLine} based on condition evaluation (${condStr}).`;

  return {
    directExplanation,
    reasoningSteps: [
      `Evaluated conditional expression at Line ${branchLine}.`,
      `Expression yielded: ${condStr}.`,
      `In JavaScript truthiness semantics, ${condStr} coerces to ${isTruthy ? 'true' : 'false'}.`,
      isTruthy
        ? 'Control flow followed the true path into the positive branch block.'
        : 'Control flow followed the false path (else branch or skipping the block).'
    ],
    connectionToExecution: `Condition at Line ${branchLine} evaluated to ${condStr} (${isTruthy ? 'truthy' : 'falsy'}).`,
    jsConcept: 'Truthiness & Boolean Coercion',
    takeaway: 'JavaScript converts any condition to boolean: 0, "", null, undefined, and NaN are falsy; all other values are truthy.'
  };
}

/**
 * Explains function calls, parameters, and stack frames.
 */
function explainFunction(input: AdapterInput): AiExplainResponse {
  const { session, currentStep = 0, totalSteps = input.session?.totalSteps ?? 0, currentSnapshot } = input;
  const currentEvent = input.currentEvent || (session?.timeline ? session.timeline[currentStep] : null);

  if (totalSteps === 0) {
    return explainNoExecution();
  }

  const stepNumber = currentStep + 1;
  const line = currentEvent?.location?.line ?? currentSnapshot?.location?.line ?? 'unknown';
  const callStack = currentSnapshot?.callStack || [];

  // Check if current event is a function call or return
  const isCall = currentEvent?.type === 'function_call';
  const isReturn = currentEvent?.type === 'function_return';

  if (!isCall && !isReturn && callStack.length <= 1) {
    return {
      directExplanation: `Currently executing in the top-level Global Execution Context at line ${line}. No custom function is currently active on the call stack.`,
      reasoningSteps: [
        'Inspected active call stack frames.',
        'Only the default global execution frame is present.',
        'Step forward to a function declaration invocation (e.g. myFunction()) to observe stack frame creation.'
      ],
      connectionToExecution: `Step ${stepNumber}/${totalSteps}: Global context (Call Stack Depth: 1).`,
      jsConcept: 'Global Execution Context',
      takeaway: 'Before any functions are called, JavaScript begins execution in the global context.'
    };
  }

  const topFrame = callStack.length > 0 ? callStack[callStack.length - 1] : null;
  const funcName = topFrame?.functionName || currentEvent?.description?.replace(/^Call function\s+/i, '') || 'anonymous';
  const depth = callStack.length;

  if (isReturn) {
    const retValStr = formatValue(currentEvent?.value);
    return {
      directExplanation: `Function ${funcName}() returned ${retValStr} at line ${line}. Its local stack frame was destroyed and control returned to the caller.`,
      reasoningSteps: [
        `Return statement evaluated at Line ${line}.`,
        `Returned value: ${retValStr}.`,
        `Popped "${funcName}()" frame from the call stack (new depth: ${Math.max(1, depth - 1)}).`,
        'Restored the caller execution context and resumed evaluation at the call site.'
      ],
      connectionToExecution: `Function Return: ${funcName}() => ${retValStr} at Step ${stepNumber}.`,
      jsConcept: 'Function Return & Stack Frame Deallocation',
      takeaway: 'When a function returns, its local scope is destroyed unless variables are captured in a closure.'
    };
  }

  const callerFrame = callStack.length > 1 ? callStack[callStack.length - 2] : null;
  const callerName = callerFrame ? `${callerFrame.functionName}()` : 'Global';

  return {
    directExplanation: `Function ${funcName}() is active on the call stack at line ${line} (called from ${callerName}). Stack depth is ${depth}.`,
    reasoningSteps: [
      `Invoked function "${funcName}()".`,
      `Created new stack frame [ID: ${topFrame?.frameId || 'active'}] at depth ${depth}.`,
      `Caller context: ${callerName}.`,
      'Local parameter and variable scope is isolated from parent execution contexts.'
    ],
    connectionToExecution: `Call Stack: ${callStack.map(f => f.functionName + '()').join(' -> ')} at Step ${stepNumber}.`,
    jsConcept: 'Call Stack & Execution Frames',
    takeaway: 'The call stack operates LIFO (Last In, First Out). Every nested function call pushes a new frame.'
  };
}

/**
 * Explains runtime errors or clean completion.
 */
function explainError(input: AdapterInput): AiExplainResponse {
  const { session, currentStep = 0, totalSteps = input.session?.totalSteps ?? 0, currentEvent, currentSnapshot, error: inputError } = input;

  const err = inputError || currentSnapshot?.error || session?.result?.error;

  if (!err) {
    if (totalSteps === 0) {
      return explainNoExecution();
    }
    return {
      directExplanation: 'No runtime errors have been recorded in this execution. The program ran cleanly without throwing uncaught exceptions.',
      reasoningSteps: [
        `Inspected execution status across all ${totalSteps} steps.`,
        'No syntax, reference, or type exceptions were raised.',
        'All AST nodes were evaluated according to standard JavaScript semantics.'
      ],
      connectionToExecution: `Execution Status: Clean (0 errors recorded across ${totalSteps} steps).`,
      jsConcept: 'Clean Execution & Error Prevention',
      takeaway: 'Code that avoids unhandled exceptions executes to completion uninterrupted.'
    };
  }

  const errName = err.name || 'RuntimeError';
  const errMsg = err.message || 'An error occurred during execution.';
  const errLine = err.location?.line ?? currentEvent?.location?.line ?? 'unknown';

  let diagnosis = 'The JavaScript interpreter encountered an invalid operation.';
  let jsConcept = 'JavaScript Runtime Exception';
  let takeaway = 'Errors halt synchronous execution immediately unless caught in a try/catch block.';

  if (errName === 'ReferenceError') {
    diagnosis = 'A ReferenceError occurs when code attempts to access a variable identifier that does not exist in the current lexical environment or is accessed in the Temporal Dead Zone before initialization.';
    jsConcept = 'ReferenceError & Lexical Scoping';
    takeaway = 'Ensure variables are declared with let, const, or var before referencing them in expressions.';
  } else if (errName === 'TypeError') {
    diagnosis = 'A TypeError occurs when an operation is performed on a value of an incompatible type (e.g. calling a non-function, or reading properties of null/undefined).';
    jsConcept = 'TypeError & Value Operations';
    takeaway = 'Verify that variables are non-null and have the expected type before invoking or accessing properties.';
  }

  return {
    directExplanation: `${errName}: ${errMsg} at line ${errLine}. ${diagnosis}`,
    reasoningSteps: [
      `Exception thrown at Line ${errLine}: ${errName}.`,
      `Message: "${errMsg}".`,
      'Synchronous AST interpretation was halted at this exact step.',
      'No subsequent statements were executed.'
    ],
    connectionToExecution: `Error: ${errName} ("${errMsg}") at Line ${errLine} (Step ${currentStep + 1}/${totalSteps}).`,
    jsConcept,
    takeaway
  };
}

/**
 * Generates an end-to-end pedagogical summary of the entire recorded execution.
 */
function explainSummary(input: AdapterInput): AiExplainResponse {
  const { session, totalSteps = session?.totalSteps ?? 0 } = input;

  if (!session || totalSteps === 0 || !session.timeline) {
    return explainNoExecution();
  }

  const timeline = session.timeline;

  // Aggregate telemetry
  let varDecls = 0;
  let varMutations = 0;
  let functionCalls = 0;
  let conditionsChecked = 0;
  let consoleLogs = 0;
  let errorsCaught = 0;
  const variableNames = new Set<string>();

  for (const evt of timeline) {
    if (evt.type === 'variable_declare' || evt.type === 'variable_init') {
      varDecls++;
      if (evt.variable) variableNames.add(evt.variable);
    } else if (evt.type === 'variable_reassign') {
      varMutations++;
      if (evt.variable) variableNames.add(evt.variable);
    } else if (evt.type === 'function_call') {
      functionCalls++;
    } else if (evt.type === 'condition_evaluate') {
      conditionsChecked++;
    } else if (evt.type === 'console_output') {
      consoleLogs++;
    } else if (evt.type === 'runtime_error') {
      errorsCaught++;
    }
  }

  const status = (session.result?.success !== false && errorsCaught === 0) ? 'completed' : 'error';
  const varList = Array.from(variableNames).slice(0, 6).join(', ') || 'none';

  const directExplanation = `Program executed ${totalSteps} discrete steps (${status === 'completed' ? 'completed successfully' : 'terminated with error'}). Created ${variableNames.size} variable(s) (${varList}), evaluated ${conditionsChecked} condition(s), and executed ${functionCalls} function call(s).`;

  const reasoningSteps = [
    `Total recorded steps: ${totalSteps}.`,
    `Variables declared/initialized: ${varDecls}; reassignments: ${varMutations}.`,
    `Conditional branches evaluated: ${conditionsChecked}.`,
    `Function invocations: ${functionCalls}.`,
    `Console messages produced: ${consoleLogs}.`,
    status === 'completed'
      ? 'Execution finished normally without runtime exceptions.'
      : 'Execution terminated early due to an unhandled exception.'
  ];

  return {
    directExplanation,
    reasoningSteps,
    connectionToExecution: `Summary: ${totalSteps} steps | ${variableNames.size} variables | ${functionCalls} calls | Status: ${status}.`,
    jsConcept: 'End-to-End Program State Evolution',
    takeaway: 'Watching the full progression of events builds a complete mental model of JavaScript runtime semantics.'
  };
}

/**
 * Main dispatcher for the deterministic local explanation service.
 * Dispatches to the appropriate deterministic analyzer based on questionType.
 */
export function generateLocalExplanation(
  questionType: QuestionType,
  userPrompt?: string,
  input: AdapterInput = { sourceCode: '' }
): AiExplainResponse {
  switch (questionType) {
    case 'step':
      return explainStep(input);
    case 'variable':
      return explainVariable(input);
    case 'branch':
      return explainBranch(input);
    case 'function':
      return explainFunction(input);
    case 'error':
      return explainError(input);
    case 'summary':
      return explainSummary(input);
    case 'custom':
    default: {
      // For custom free-form inquiries, attempt intent detection on the user prompt
      const promptLower = (userPrompt || '').toLowerCase();
      if (promptLower.includes('error') || promptLower.includes('fail') || promptLower.includes('wrong')) {
        return explainError(input);
      }
      if (promptLower.includes('var') || promptLower.includes('change') || promptLower.includes('value') || promptLower.includes('mutate')) {
        return explainVariable(input);
      }
      if (promptLower.includes('branch') || promptLower.includes('if') || promptLower.includes('else') || promptLower.includes('condition')) {
        return explainBranch(input);
      }
      if (promptLower.includes('call') || promptLower.includes('func') || promptLower.includes('stack')) {
        return explainFunction(input);
      }
      if (promptLower.includes('summary') || promptLower.includes('overview') || promptLower.includes('all') || promptLower.includes('program')) {
        return explainSummary(input);
      }
      // Default fallback to explain step
      return explainStep(input);
    }
  }
}
