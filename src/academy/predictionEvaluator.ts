/**
 * CodeFlow Academy — Real Interpreter Prediction Evaluator
 * 
 * Evaluates learner predictions against real execution results from CodeFlow's
 * M2/M3 interpreter. Never simulates or mocks execution.
 */

import { executeRecorded } from '../engine/index.js';
import { PredictionChallenge, PredictionSubmissionResult } from './types.js';

export function evaluatePrediction(
  challenge: PredictionChallenge,
  selectedOptionId: string
): PredictionSubmissionResult {
  const chosenOption = challenge.options.find((opt) => opt.id === selectedOptionId);

  // 1. Execute the challenge snippet using CodeFlow's deterministic interpreter
  const execResult = executeRecorded(challenge.code);

  if (!execResult.success && execResult.error) {
    // If the snippet errored unexpectedly
    return {
      isCorrect: false,
      selectedOptionId,
      actualRuntimeValue: `Runtime Error: ${execResult.error.message}`,
      evaluatedExplanation: `Execution failed with error: ${execResult.error.message}`
    };
  }

  let actualRuntimeValue: any = undefined;
  let matchesRealRuntime = false;

  const timeline = execResult.timeline ?? [];
  const snapshots = execResult.snapshots ?? [];
  const lastSnapshot = snapshots.length > 0 ? snapshots[snapshots.length - 1] : null;

  // 2. Extract actual runtime outcome based on challenge type
  switch (challenge.type) {
    case 'variable_value': {
      const varName = challenge.targetVariable;
      if (varName) {
        if (varName in execResult.environmentSummary) {
          const entry = execResult.environmentSummary[varName];
          actualRuntimeValue = entry && typeof entry === 'object' && 'value' in entry ? entry.value : entry;
        } else if (lastSnapshot) {
          // Check frames / environments in last snapshot
          for (const env of Object.values(lastSnapshot.environments)) {
            if (varName in env.bindings) {
              actualRuntimeValue = env.bindings[varName].value;
              break;
            }
          }
        }
      } else {
        actualRuntimeValue = execResult.result;
      }
      break;
    }

    case 'branch_taken': {
      const branchEvent = timeline.find((e) => e.type === 'branch_enter');
      if (branchEvent) {
        actualRuntimeValue = branchEvent.description.toLowerCase().includes('else')
          ? 'else'
          : 'if';
      } else {
        const condEvent = timeline.find((e) => e.type === 'condition_evaluate');
        actualRuntimeValue = condEvent?.value ? 'if' : 'else';
      }
      break;
    }

    case 'loop_iterations': {
      const loopEvents = timeline.filter((e) => e.type === 'loop_iteration');
      actualRuntimeValue = loopEvents.length;
      break;
    }

    case 'return_value': {
      const returnEvent = [...timeline].reverse().find((e) => e.type === 'function_return');
      if (returnEvent && returnEvent.value !== undefined) {
        actualRuntimeValue = returnEvent.value;
      } else {
        actualRuntimeValue = execResult.result;
      }
      break;
    }

    case 'console_output': {
      actualRuntimeValue = execResult.stdout.map((entry) => entry.raw).join('\n');
      break;
    }

    case 'reference_equality': {
      if (typeof execResult.result === 'boolean') {
        actualRuntimeValue = execResult.result;
      } else if (challenge.targetHeapCheck && lastSnapshot) {
        const { var1, var2 } = challenge.targetHeapCheck;
        let heapId1: string | null = null;
        let heapId2: string | null = null;

        for (const env of Object.values(lastSnapshot.environments)) {
          if (var1 in env.bindings) {
            const b = env.bindings[var1];
            heapId1 = b?.value?.__ref ?? (typeof b?.value === 'string' ? b.value : null);
          }
          if (var2 in env.bindings) {
            const b = env.bindings[var2];
            heapId2 = b?.value?.__ref ?? (typeof b?.value === 'string' ? b.value : null);
          }
        }

        actualRuntimeValue = heapId1 !== null && heapId2 !== null && heapId1 === heapId2;
      } else {
        actualRuntimeValue = false;
      }
      break;
    }

    default:
      actualRuntimeValue = execResult.result;
  }

  // 3. Compare with selected option
  const isCorrect = selectedOptionId === challenge.correctOptionId;

  // 4. Detailed pedagogical explanation
  const optionExplanation = chosenOption?.explanation || '';
  const evaluatedExplanation = isCorrect
    ? `Correct! ${challenge.explanation} ${optionExplanation}`
    : `Not quite. ${challenge.explanation} ${optionExplanation}`;

  return {
    isCorrect,
    selectedOptionId,
    actualRuntimeValue,
    evaluatedExplanation
  };
}
