/**
 * CodeFlow — Universal Visual State Adapter (M7)
 * 
 * Translates M3 ExecutionSession, snapshots, and events into a pure,
 * fully reconstructed VisualState at any selected historical step.
 * 
 * Completely deterministic and memoized. Does not simulate code or invent values.
 */

import { ExecutionSession } from '../engine/session/ExecutionSession.js';
import { ExecutionEvent } from '../engine/types/events.js';
import { ExecutionSnapshot, HeapEntitySnapshot } from '../engine/types/snapshot.js';
import {
  ExecutionNode,
  VisualAiContext,
  VisualAiQuickAction,
  VisualDecision,
  VisualExecutionMap,
  VisualExecutionMapEdge,
  VisualExecutionMapNode,
  VisualFunctionFrame,
  VisualHeapEntity,
  VisualLoop,
  VisualRecursionNode,
  VisualReferenceConnection,
  VisualState,
  VisualVariable
} from './types.js';

// Cache to prevent recomputation on re-renders when stepIndex has not changed
const visualStateCache = new WeakMap<ExecutionSession, Map<number, VisualState>>();

/**
 * Extracts heap ID from a raw value or serialized reference object.
 */
export function extractHeapId(val: any): string | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'object' && typeof val.__ref === 'string') return val.__ref;
  if (typeof val === 'string') {
    if (val.startsWith('@heap-')) return val.slice(1);
    if (val.startsWith('heap-')) return val;
  }
  return null;
}

/**
 * Creates an empty/initial VisualState for idle or uninitialized sessions.
 */
export function createEmptyVisualState(): VisualState {
  return {
    stepIndex: 0,
    totalSteps: 0,
    status: 'idle',
    activeLocation: null,
    currentEvent: null,
    nodes: [],
    activeNodeId: null,
    decision: null,
    decisionHistory: [],
    loop: null,
    activeFunction: null,
    callStack: [],
    recursionTree: [],
    isRecursive: false,
    variables: [],
    heapEntities: {},
    references: [],
    executionMap: {
      nodes: [],
      edges: [],
      currentNodeId: null
    },
    aiContext: {
      visualSummary: 'Ready to execute. Write code and click Run to begin visual observation.',
      activeConcept: 'Program Initialization',
      suggestedActions: [
        { label: 'Summarise Program', questionType: 'summary', prompt: 'Provide an overview of this program.' }
      ]
    }
  };
}

/**
 * Extracts human-readable condition text from source code by line number.
 */
function extractConditionText(source: string, line: number): string {
  if (!source || line <= 0) return 'condition';
  const lines = source.split('\n');
  const rawLine = (lines[line - 1] || '').trim();
  const match = rawLine.match(/(?:if|while)\s*\((.+)\)/);
  if (match && match[1]) {
    return match[1].trim();
  }
  const forMatch = rawLine.match(/for\s*\([^;]*;\s*([^;]+);/);
  if (forMatch && forMatch[1]) {
    return forMatch[1].trim();
  }
  return rawLine.replace(/\{.*$/, '').trim() || `Line ${line} condition`;
}

/**
 * Primary Visual State Adapter.
 * Reconstructs the complete visual scene for any step index in an execution session.
 */
export function adaptExecutionVisualState(
  session: ExecutionSession | null | undefined,
  stepIndex: number
): VisualState {
  if (!session || session.totalSteps === 0) {
    return createEmptyVisualState();
  }

  // Check cache
  let sessionCache = visualStateCache.get(session);
  if (!sessionCache) {
    sessionCache = new Map<number, VisualState>();
    visualStateCache.set(session, sessionCache);
  }

  const clampedStep = Math.max(0, Math.min(stepIndex, session.totalSteps - 1));
  const cached = sessionCache.get(clampedStep);
  if (cached) {
    return cached;
  }

  const totalSteps = session.totalSteps;
  const snapshot = session.getSnapshot(clampedStep);
  const currentEvent = session.getEvent(clampedStep);
  const timeline = session.timeline;
  const source = session.source || '';
  const pastEvents = timeline.slice(0, clampedStep + 1);

  const activeLoc = snapshot?.location ?? currentEvent?.location ?? null;
  const activeLine = activeLoc?.line ?? null;

  // 1. RECONSTRUCT CONTROL FLOW NODES
  const nodeMap = new Map<string, ExecutionNode>();
  const lineToNodeId = new Map<number, string>();

  // Scan entire timeline to identify all static execution points
  for (let i = 0; i < timeline.length; i++) {
    const evt = timeline[i];
    const line = evt.location?.line;
    if (!line) continue;

    const nodeId = `node-line-${line}`;
    lineToNodeId.set(line, nodeId);

    if (!nodeMap.has(nodeId)) {
      let nodeType: ExecutionNode['type'] = 'expression';
      let label = `Line ${line}`;

      if (evt.type === 'variable_declare' || evt.type === 'variable_init') {
        nodeType = 'declaration';
        label = `let ${evt.variable || 'var'}`;
      } else if (evt.type === 'variable_reassign') {
        nodeType = 'assignment';
        label = `${evt.variable} = ...`;
      } else if (evt.type === 'condition_evaluate' || evt.type === 'branch_enter') {
        nodeType = 'condition';
        label = extractConditionText(source, line);
      } else if (evt.type === 'loop_iteration') {
        nodeType = 'loop_body';
        label = `Loop Iteration`;
      } else if (evt.type === 'function_call') {
        nodeType = 'function_call';
        const fnName = evt.variable || 'call';
        label = `${fnName}()`;
      } else if (evt.type === 'function_return') {
        nodeType = 'function_return';
        label = `return ${evt.value !== undefined ? JSON.stringify(evt.value) : ''}`;
      } else if (evt.type === 'console_output') {
        nodeType = 'console';
        label = `console.log(...)`;
      } else if (evt.type === 'property_change' || evt.type === 'element_change') {
        nodeType = 'heap_mutate';
        label = `Mutate @${evt.heapId}[${evt.key}]`;
      } else if (evt.type === 'runtime_error') {
        nodeType = 'error';
        label = `Error at Line ${line}`;
      }

      nodeMap.set(nodeId, {
        id: nodeId,
        type: nodeType,
        label,
        line,
        column: evt.location?.column,
        state: 'pending',
        executionCount: 0,
        isCurrent: false,
        lastStepIndex: -1,
        eventIds: []
      });
    }

    const node = nodeMap.get(nodeId)!;
    node.eventIds.push(evt.id);
  }

  // Calculate past execution counts and states up to clampedStep
  let activeNodeId: string | null = null;
  for (let i = 0; i <= clampedStep; i++) {
    const evt = timeline[i];
    const line = evt.location?.line;
    if (!line) continue;
    const nodeId = lineToNodeId.get(line);
    if (!nodeId) continue;
    const node = nodeMap.get(nodeId);
    if (node) {
      node.executionCount++;
      node.lastStepIndex = i;
      node.state = 'completed';
    }
  }

  if (activeLine && lineToNodeId.has(activeLine)) {
    activeNodeId = lineToNodeId.get(activeLine)!;
    const activeNode = nodeMap.get(activeNodeId);
    if (activeNode) {
      activeNode.isCurrent = true;
      activeNode.state = currentEvent?.type === 'runtime_error' ? 'error' : 'executing';
    }
  }

  const nodes = Array.from(nodeMap.values()).sort((a, b) => a.line - b.line);

  // 2. RECONSTRUCT DECISION / BRANCH STATE
  const decisionHistory: VisualDecision[] = [];
  let latestDecision: VisualDecision | null = null;

  for (let i = 0; i < pastEvents.length; i++) {
    const evt = pastEvents[i];
    if (evt.type === 'condition_evaluate' || evt.type === 'branch_enter') {
      const line = evt.location?.line ?? 1;
      const conditionText = extractConditionText(source, line);
      const isBool = typeof evt.value === 'boolean';
      const evaluatedValue = isBool ? evt.value : (evt.type === 'branch_enter' ? true : null);
      const activeBranch = evaluatedValue === true ? 'true' : evaluatedValue === false ? 'false' : null;

      const dec: VisualDecision = {
        conditionText,
        evaluatedValue,
        activeBranch,
        line,
        stepIndex: i,
        description: evt.description,
        isCurrent: i === clampedStep
      };

      decisionHistory.push(dec);
      latestDecision = dec;
    }
  }

  // 3. RECONSTRUCT LOOP & ITERATION STATE
  let activeLoop: VisualLoop | null = null;
  const loopIterations: VisualLoop['iterationHistory'] = [];
  let loopCount = 0;
  let lastLoopLine = 1;
  let lastLoopType: 'for' | 'while' = 'for';

  for (let i = 0; i < pastEvents.length; i++) {
    const evt = pastEvents[i];
    if (evt.type === 'loop_iteration') {
      loopCount++;
      const line = evt.location?.line ?? lastLoopLine;
      lastLoopLine = line;
      if (evt.description.toLowerCase().includes('while')) {
        lastLoopType = 'while';
      }
      loopIterations.push({
        iteration: loopCount,
        stepIndex: i,
        value: evt.value,
        line
      });
    }
  }

  if (loopCount > 0 || currentEvent?.type === 'loop_iteration') {
    let stage: VisualLoop['stage'] = 'body';
    if (currentEvent?.type === 'condition_evaluate') {
      stage = 'condition';
    } else if (currentEvent?.type === 'variable_reassign') {
      stage = 'update';
    } else if (currentEvent?.type === 'loop_iteration') {
      stage = 'body';
    }

    // Determine current index variable from active environment
    let indexVarObj: VisualLoop['indexVariable'] | undefined;
    if (snapshot) {
      for (const env of Object.values(snapshot.environments)) {
        if (env.bindings['i']) {
          indexVarObj = { name: 'i', value: env.bindings['i'].value };
          break;
        } else if (env.bindings['index']) {
          indexVarObj = { name: 'index', value: env.bindings['index'].value };
          break;
        }
      }
    }

    const isTerminated = currentEvent?.type === 'condition_evaluate' && currentEvent.value === false;

    activeLoop = {
      loopType: lastLoopType,
      line: lastLoopLine,
      currentIteration: loopCount,
      totalIterationsSoFar: loopCount,
      stage: isTerminated ? 'terminated' : stage,
      indexVariable: indexVarObj,
      conditionText: extractConditionText(source, lastLoopLine),
      conditionResult: currentEvent?.type === 'condition_evaluate' ? Boolean(currentEvent.value) : true,
      isTerminated,
      iterationHistory: loopIterations
    };
  }

  // 4. RECONSTRUCT FUNCTION FRAMES & RECURSION
  const callStackFrames: VisualFunctionFrame[] = [];
  if (snapshot?.callStack) {
    for (let i = 0; i < snapshot.callStack.length; i++) {
      const frame = snapshot.callStack[i];
      const env = snapshot.environments[frame.environmentId];
      const params: Record<string, any> = {};
      const locals: Record<string, any> = {};

      if (env) {
        for (const [k, b] of Object.entries(env.bindings)) {
          if (b.state === 'initialized') {
            locals[k] = b.value;
          }
        }
      }

      callStackFrames.push({
        frameId: frame.frameId,
        functionName: frame.functionName,
        callSiteLine: frame.callLocation?.line,
        depth: i,
        parameters: params,
        localVariables: locals,
        isReturning: currentEvent?.type === 'function_return' && i === snapshot.callStack.length - 1,
        returnValue: currentEvent?.type === 'function_return' ? currentEvent.value : undefined,
        isCurrent: i === snapshot.callStack.length - 1
      });
    }
  }

  const activeFunction = callStackFrames.length > 0 ? callStackFrames[callStackFrames.length - 1] : null;

  // Track recursion tree
  const recursionTree: VisualRecursionNode[] = [];
  const funcCallStack: VisualRecursionNode[] = [];
  let isRecursiveProgram = false;

  for (let i = 0; i < pastEvents.length; i++) {
    const evt = pastEvents[i];
    if (evt.type === 'function_call') {
      const funcName = evt.variable || evt.description.match(/Called function '([^']+)'/)?.[1] || 'anonymous';
      const parent = funcCallStack.length > 0 ? funcCallStack[funcCallStack.length - 1] : null;

      if (parent && parent.functionName === funcName) {
        isRecursiveProgram = true;
      }

      const recNode: VisualRecursionNode = {
        id: `call-${i}-${funcName}`,
        parentId: parent?.id ?? null,
        functionName: funcName,
        depth: funcCallStack.length,
        args: evt.value ?? {},
        status: 'active',
        stepIndex: i
      };

      funcCallStack.push(recNode);
      recursionTree.push(recNode);
    } else if (evt.type === 'function_return') {
      const top = funcCallStack.pop();
      if (top) {
        top.returnValue = evt.value;
        top.status = 'completed';
      }
    }
  }

  // 5. RECONSTRUCT VARIABLES & ACTIVE SCOPES
  const visualVariables: VisualVariable[] = [];
  const heapRefCounts = new Map<string, string[]>();

  if (snapshot) {
    for (const [envId, env] of Object.entries(snapshot.environments)) {
      for (const [name, b] of Object.entries(env.bindings)) {
        if (name === 'console' || name === 'undefined') continue; // filter standard globals

        const pointsToHeapId = extractHeapId(b.value);
        if (pointsToHeapId) {
          const list = heapRefCounts.get(pointsToHeapId) || [];
          if (!list.includes(name)) list.push(name);
          heapRefCounts.set(pointsToHeapId, list);
        }

        const isChanged = currentEvent?.variable === name &&
          (currentEvent.type === 'variable_declare' ||
           currentEvent.type === 'variable_init' ||
           currentEvent.type === 'variable_reassign');

        visualVariables.push({
          name,
          scopeId: envId,
          scopeName: env.name || env.type,
          kind: b.kind,
          state: b.state,
          value: b.value,
          oldValue: isChanged ? currentEvent?.oldValue : undefined,
          isChangedAtCurrentStep: Boolean(isChanged),
          changeType: currentEvent?.type === 'variable_declare' ? 'declared'
            : currentEvent?.type === 'variable_init' ? 'initialized'
            : currentEvent?.type === 'variable_reassign' ? 'reassigned' : undefined,
          pointsToHeapId: pointsToHeapId ?? undefined
        });
      }
    }
  }

  // 6. RECONSTRUCT HEAP & MEMORY REFERENCES
  const visualHeapEntities: Record<string, VisualHeapEntity> = {};
  const visualReferences: VisualReferenceConnection[] = [];

  if (snapshot?.heap) {
    for (const [rawHeapId, entity] of Object.entries(snapshot.heap)) {
      const cleanId = rawHeapId.startsWith('heap-') ? rawHeapId : `heap-${rawHeapId}`;
      const referencingVars = heapRefCounts.get(cleanId) || heapRefCounts.get(rawHeapId) || [];

      const isTargetMutated = Boolean(
        currentEvent?.heapId === cleanId ||
        currentEvent?.heapId === rawHeapId
      );

      visualHeapEntities[cleanId] = {
        id: cleanId,
        type: entity.type,
        properties: entity.properties,
        elements: entity.elements,
        referencingVariables: referencingVars,
        isMutatedAtCurrentStep: isTargetMutated,
        mutatedKey: isTargetMutated ? currentEvent?.key : undefined,
        oldValue: isTargetMutated ? currentEvent?.oldValue : undefined,
        newValue: isTargetMutated ? currentEvent?.value : undefined
      };

      for (const vName of referencingVars) {
        visualReferences.push({
          id: `ref-${vName}-${cleanId}`,
          fromVariable: vName,
          fromScopeName: 'scope',
          toHeapId: cleanId,
          isShared: referencingVars.length > 1,
          isTargetMutated
        });
      }
    }
  }

  // 7. RECONSTRUCT UNIFIED EXECUTION MAP
  const mapNodes: VisualExecutionMapNode[] = [];
  const mapEdges: VisualExecutionMapEdge[] = [];
  const seenLines = new Set<number>();

  for (let i = 0; i < timeline.length; i++) {
    const evt = timeline[i];
    const line = evt.location?.line;
    if (!line || seenLines.has(line)) continue;
    seenLines.add(line);

    let cat: VisualExecutionMapNode['category'] = 'control';
    if (evt.type === 'variable_declare' || evt.type === 'variable_init' || evt.type === 'variable_reassign') {
      cat = 'variable';
    } else if (evt.type === 'loop_iteration') {
      cat = 'loop';
    } else if (evt.type === 'function_call' || evt.type === 'function_return') {
      cat = 'function';
    } else if (evt.type === 'console_output') {
      cat = 'output';
    } else if (evt.type === 'runtime_error') {
      cat = 'error';
    }

    const isCurrent = line === activeLine;
    const isPast = pastEvents.some(e => e.location?.line === line);

    mapNodes.push({
      id: `map-node-${line}`,
      line,
      label: `L${line}`,
      category: cat,
      state: isCurrent ? 'executing' : isPast ? 'completed' : 'pending',
      executionCount: pastEvents.filter(e => e.location?.line === line).length,
      isCurrent,
      stepIndices: timeline.filter(e => e.location?.line === line).map(e => e.index)
    });
  }

  mapNodes.sort((a, b) => a.line - b.line);

  // Connect adjacent lines as execution map edges
  for (let i = 0; i < mapNodes.length - 1; i++) {
    const fromNode = mapNodes[i];
    const toNode = mapNodes[i + 1];
    const isTraversed = fromNode.state === 'completed' && toNode.state !== 'pending';
    const isCurrentEdge = fromNode.isCurrent;

    mapEdges.push({
      id: `edge-${fromNode.id}-${toNode.id}`,
      fromId: fromNode.id,
      toId: toNode.id,
      type: 'sequence',
      isTraversed,
      isCurrent: isCurrentEdge
    });
  }

  const executionMap: VisualExecutionMap = {
    nodes: mapNodes,
    edges: mapEdges,
    currentNodeId: activeLine ? `map-node-${activeLine}` : null
  };

  // 8. COMPOSE GROUNDED AI CONTEXT
  let activeConcept = 'Sequential Execution';
  let summary = `Step ${clampedStep + 1} of ${totalSteps}`;
  const suggestedActions: VisualAiQuickAction[] = [
    { label: 'Explain Step', questionType: 'step', prompt: 'Explain what happens at this execution step.' }
  ];

  if (currentEvent) {
    summary = `${currentEvent.description}`;

    if (currentEvent.type === 'condition_evaluate' || currentEvent.type === 'branch_enter') {
      activeConcept = 'Control Flow & Branching';
      suggestedActions.push({
        label: 'Explain Decision',
        questionType: 'branch',
        prompt: `Why did the condition evaluate to ${currentEvent.value}?`
      });
    } else if (currentEvent.type === 'loop_iteration') {
      activeConcept = 'Iteration & Loops';
      suggestedActions.push({
        label: 'Explain Loop Cycle',
        questionType: 'custom',
        prompt: 'Explain the loop condition and how iteration updates variables.'
      });
    } else if (currentEvent.type === 'variable_reassign' || currentEvent.type === 'variable_init') {
      activeConcept = 'State Mutation & Scopes';
      suggestedActions.push({
        label: 'Explain Variable Change',
        questionType: 'variable',
        prompt: `Explain why ${currentEvent.variable} changed to ${JSON.stringify(currentEvent.value)}.`
      });
    } else if (currentEvent.type === 'heap_allocate' || currentEvent.type === 'property_change' || currentEvent.type === 'element_change') {
      activeConcept = 'Heap Memory & References';
      suggestedActions.push({
        label: 'Explain Memory Mutation',
        questionType: 'custom',
        prompt: 'Explain how pointer aliasing and heap mutations affect shared object references.'
      });
    } else if (currentEvent.type === 'function_call' || currentEvent.type === 'function_return') {
      activeConcept = 'Call Stack & Functions';
      suggestedActions.push({
        label: 'Explain Function Stack',
        questionType: 'function',
        prompt: 'Explain function frame activation and call stack management.'
      });
    } else if (currentEvent.type === 'runtime_error') {
      activeConcept = 'Runtime Error Diagnostics';
      suggestedActions.push({
        label: 'Explain Error',
        questionType: 'error',
        prompt: 'Why did the JavaScript runtime throw this error at this step?'
      });
    }
  }

  const resultState: VisualState = {
    stepIndex: clampedStep,
    totalSteps,
    status: snapshot?.status ?? 'running',
    activeLocation: activeLoc,
    currentEvent,
    nodes,
    activeNodeId,
    decision: latestDecision,
    decisionHistory,
    loop: activeLoop,
    activeFunction,
    callStack: callStackFrames,
    recursionTree,
    isRecursive: isRecursiveProgram,
    variables: visualVariables,
    heapEntities: visualHeapEntities,
    references: visualReferences,
    executionMap,
    aiContext: {
      visualSummary: summary,
      activeConcept,
      suggestedActions
    }
  };

  sessionCache.set(clampedStep, resultState);
  return resultState;
}
