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
    loops: [],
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
 * Extracts a concise, non-comment source code snippet for an executed line (F15).
 * Returns undefined if source is absent or the line is empty/comment-only.
 */
function extractSourceSnippet(source: string, line: number): string | undefined {
  if (!source || line <= 0) return undefined;
  const lines = source.split('\n');
  const raw = lines[line - 1];
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
    return undefined;
  }
  return trimmed.length > 56 ? `${trimmed.slice(0, 53)}...` : trimmed;
}

/**
 * Checks whether the statement on a source line begins with a loop construct,
 * ignoring pure comment lines.
 */
function isLoopHeaderSourceLine(source: string, line: number): boolean {
  const snippet = extractSourceSnippet(source, line);
  if (!snippet) return false;
  return /^(?:for|while|do)\b/.test(snippet);
}

/**
 * Extracts a loop index/condition variable identifier purely from loop syntax
 * without ever guessing or fabricating a default variable name (F18).
 */
function extractLoopVariableName(source: string, line: number): string | null {
  const snippet = extractSourceSnippet(source, line);
  if (!snippet) return null;

  const forMatch = snippet.match(/^for\s*\(\s*(?:let|var|const)?\s*([a-zA-Z_$][\w$]*)/);
  if (forMatch?.[1]) return forMatch[1];

  const whileMatch = snippet.match(/^while\s*\(\s*([a-zA-Z_$][\w$]*)/);
  if (whileMatch?.[1]) return whileMatch[1];

  return null;
}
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

  // 3. RECONSTRUCT LOOP & ITERATION STATE (scoped independently per loop line F18)
  interface AccumulatedLoop {
    loopType: 'for' | 'while';
    line: number;
    currentIteration: number;
    iterations: VisualLoop['iterationHistory'];
    lastConditionResult?: boolean;
    isTerminated: boolean;
    lastStepIndex: number;
  }

  const loopsByLine = new Map<number, AccumulatedLoop>();
  let lastTouchedLoopLine: number | null = null;

  for (let i = 0; i < pastEvents.length; i++) {
    const evt = pastEvents[i];
    const evtLine = evt.location?.line;
    if (evt.type === 'loop_iteration' && evtLine) {
      let acc = loopsByLine.get(evtLine);
      if (!acc) {
        acc = {
          loopType: evt.description.toLowerCase().includes('while') ? 'while' : 'for',
          line: evtLine,
          currentIteration: 0,
          iterations: [],
          lastConditionResult: true,
          isTerminated: false,
          lastStepIndex: i
        };
        loopsByLine.set(evtLine, acc);
      }
      const iterNum = typeof evt.value === 'number' ? evt.value : acc.iterations.length + 1;
      acc.currentIteration = iterNum;
      acc.isTerminated = false;
      acc.lastConditionResult = true;
      acc.lastStepIndex = i;
      acc.iterations.push({
        iteration: iterNum,
        stepIndex: i,
        value: evt.value,
        line: evtLine
      });
      lastTouchedLoopLine = evtLine;
    } else if (evt.type === 'condition_evaluate' && evtLine && loopsByLine.has(evtLine)) {
      const acc = loopsByLine.get(evtLine)!;
      acc.lastConditionResult = Boolean(evt.value);
      acc.isTerminated = evt.value === false;
      acc.lastStepIndex = i;
      lastTouchedLoopLine = evtLine;
    }
  }

  const allLoops: VisualLoop[] = Array.from(loopsByLine.values()).map((acc) => {
    const isFocusedLoop = acc.line === lastTouchedLoopLine;
    let stage: VisualLoop['stage'] = acc.isTerminated ? 'terminated' : 'body';
    if (isFocusedLoop && !acc.isTerminated) {
      if (currentEvent?.type === 'condition_evaluate') {
        stage = 'condition';
      } else if (currentEvent?.type === 'variable_reassign') {
        stage = 'update';
      }
    }

    const declaredVarName = extractLoopVariableName(source, acc.line);
    let indexVarObj: VisualLoop['indexVariable'] | undefined;
    if (declaredVarName) {
      const candidateSnaps = [snapshot, session.getSnapshot(acc.lastStepIndex)];
      for (const candidateSnap of candidateSnaps) {
        if (!candidateSnap) continue;
        for (const env of Object.values(candidateSnap.environments)) {
          const b = env.bindings[declaredVarName];
          if (b && b.state === 'initialized') {
            indexVarObj = { name: declaredVarName, value: b.value };
            break;
          }
        }
        if (indexVarObj) break;
      }
    }

    return {
      loopType: acc.loopType,
      line: acc.line,
      currentIteration: acc.currentIteration,
      totalIterationsSoFar: acc.iterations.length,
      stage,
      indexVariable: indexVarObj,
      conditionText: extractConditionText(source, acc.line),
      conditionResult: acc.lastConditionResult ?? true,
      isTerminated: acc.isTerminated,
      iterationHistory: acc.iterations
    };
  });

  const activeLoop: VisualLoop | null =
    (activeLine && allLoops.find((l) => l.line === activeLine)) ||
    (lastTouchedLoopLine !== null ? allLoops.find((l) => l.line === lastTouchedLoopLine) : undefined) ||
    allLoops[allLoops.length - 1] ||
    null;

  // 4. RECONSTRUCT FUNCTION FRAMES & RECURSION (F17: real invocation args + activation step)
  const frameActivationMeta = new Map<string, { args?: any[]; stepIndex: number }>();
  for (let i = 0; i < pastEvents.length; i++) {
    const evt = pastEvents[i];
    if (evt.type === 'function_call') {
      const snapAtStep = session.getSnapshot(i);
      const topFrame = snapAtStep?.callStack?.[snapAtStep.callStack.length - 1];
      if (topFrame && !frameActivationMeta.has(topFrame.frameId)) {
        frameActivationMeta.set(topFrame.frameId, {
          args: Array.isArray(evt.value) ? evt.value : undefined,
          stepIndex: i
        });
      }
    }
  }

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

      const meta = frameActivationMeta.get(frame.frameId);

      callStackFrames.push({
        frameId: frame.frameId,
        functionName: frame.functionName,
        callSiteLine: frame.callLocation?.line,
        stepIndex: meta?.stepIndex,
        depth: i,
        parameters: params,
        argumentsList: meta?.args,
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
  const heapRefOwners = new Map<string, Array<{ name: string; scopeName: string }>>();

  if (snapshot) {
    for (const [envId, env] of Object.entries(snapshot.environments)) {
      const scopeLabel = env.name || env.type;
      for (const [name, b] of Object.entries(env.bindings)) {
        if (name === 'console' || name === 'undefined') continue; // filter standard globals

        const pointsToHeapId = extractHeapId(b.value);
        if (pointsToHeapId) {
          const list = heapRefOwners.get(pointsToHeapId) || [];
          if (!list.some((item) => item.name === name && item.scopeName === scopeLabel)) {
            list.push({ name, scopeName: scopeLabel });
          }
          heapRefOwners.set(pointsToHeapId, list);
        }

        const isChanged = currentEvent?.variable === name &&
          (currentEvent.type === 'variable_declare' ||
           currentEvent.type === 'variable_init' ||
           currentEvent.type === 'variable_reassign');

        visualVariables.push({
          name,
          scopeId: envId,
          scopeName: scopeLabel,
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
      const ownerEntries = heapRefOwners.get(cleanId) || heapRefOwners.get(rawHeapId) || [];
      const referencingVars = Array.from(new Set(ownerEntries.map((o) => o.name)));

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

      for (const owner of ownerEntries) {
        visualReferences.push({
          id: `ref-${owner.scopeName}-${owner.name}-${cleanId}`,
          fromVariable: owner.name,
          fromScopeName: owner.scopeName,
          toHeapId: cleanId,
          isShared: referencingVars.length > 1,
          isTargetMutated
        });
      }
    }
  }

  // 7. RECONSTRUCT UNIFIED EXECUTION MAP (F15: priority classification, source snippets & real edges)
  const mapNodes: VisualExecutionMapNode[] = [];
  const mapEdges: VisualExecutionMapEdge[] = [];
  const eventsByLine = new Map<number, ExecutionEvent[]>();

  for (let i = 0; i < timeline.length; i++) {
    const evt = timeline[i];
    const line = evt.location?.line;
    if (!line) continue;
    const list = eventsByLine.get(line) || [];
    list.push(evt);
    eventsByLine.set(line, list);
  }

  const classifyLineEvents = (line: number, evts: ExecutionEvent[]): VisualExecutionMapNode['category'] => {
    const types = new Set(evts.map((e) => e.type));
    if (types.has('runtime_error')) return 'error';
    if (types.has('loop_iteration') || isLoopHeaderSourceLine(source, line)) return 'loop';
    if (types.has('condition_evaluate') || types.has('branch_enter')) return 'control';
    if (types.has('console_output')) return 'output';
    if (types.has('function_call') || types.has('function_return')) return 'function';
    if (
      types.has('variable_declare') ||
      types.has('variable_init') ||
      types.has('variable_reassign') ||
      types.has('heap_allocate') ||
      types.has('property_change') ||
      types.has('element_change')
    ) {
      return 'variable';
    }
    return 'control';
  };

  const nodeCategoryById = new Map<string, VisualExecutionMapNode['category']>();

  for (const [line, evts] of eventsByLine.entries()) {
    const isCurrent = line === activeLine;
    const pastForLine = pastEvents.filter((e) => e.location?.line === line);
    const isPast = pastForLine.length > 0;
    const cat = classifyLineEvents(line, evts);
    const id = `map-node-${line}`;
    nodeCategoryById.set(id, cat);

    const snippet = extractSourceSnippet(source, line);
    const isLifecycleOnly = evts.every(
      (e) => e.type === 'program_start' || e.type === 'program_complete'
    );

    mapNodes.push({
      id,
      line,
      label: `L${line}`,
      codeSnippet: snippet ?? (isLifecycleOnly ? 'Program entry & completion' : undefined),
      category: cat,
      state: isCurrent ? (currentEvent?.type === 'runtime_error' ? 'error' : 'executing') : isPast ? 'completed' : 'pending',
      executionCount: pastForLine.length,
      isCurrent,
      stepIndices: evts.map((e) => e.index)
    });
  }

  mapNodes.sort((a, b) => a.line - b.line);

  // Build genuine directional execution edges from recorded chronological line transitions
  const edgeAccumulator = new Map<string, VisualExecutionMapEdge>();
  let lastTraversedEdgeKey: string | null = null;
  let lastConditionOutcome: { line: number; value: boolean } | null = null;

  for (let i = 0; i < timeline.length - 1; i++) {
    const fromEvt = timeline[i];
    if (fromEvt.type === 'condition_evaluate' && fromEvt.location?.line && typeof fromEvt.value === 'boolean') {
      lastConditionOutcome = { line: fromEvt.location.line, value: fromEvt.value };
    }

    const fromLine = fromEvt.location?.line;
    const toEvt = timeline[i + 1];
    const toLine = toEvt.location?.line;
    if (!fromLine || !toLine || fromLine === toLine) continue;

    const fromId = `map-node-${fromLine}`;
    const toId = `map-node-${toLine}`;
    const prevDepth = session.getSnapshot(i)?.callStack?.length ?? 0;
    const nextDepth = session.getSnapshot(i + 1)?.callStack?.length ?? 0;

    let edgeType: VisualExecutionMapEdge['type'] = 'sequence';
    if (fromEvt.type === 'function_call' || nextDepth > prevDepth) {
      edgeType = 'call';
    } else if (fromEvt.type === 'function_return' || nextDepth < prevDepth) {
      edgeType = 'return';
    } else if (
      toLine < fromLine &&
      (nodeCategoryById.get(toId) === 'loop' || toEvt.type === 'loop_iteration' || toEvt.type === 'condition_evaluate')
    ) {
      edgeType = 'loop_back';
    } else if (lastConditionOutcome && lastConditionOutcome.line === fromLine) {
      edgeType = lastConditionOutcome.value ? 'branch_true' : 'branch_false';
    }

    const key = `${fromId}->${toId}:${edgeType}`;
    const hasOccurred = i + 1 <= clampedStep;
    const existing = edgeAccumulator.get(key);
    if (!existing) {
      edgeAccumulator.set(key, {
        id: `edge-${fromId}-${toId}-${edgeType}`,
        fromId,
        toId,
        type: edgeType,
        isTraversed: hasOccurred,
        isCurrent: false
      });
    } else if (hasOccurred) {
      existing.isTraversed = true;
    }

    if (hasOccurred) {
      lastTraversedEdgeKey = key;
    }
  }

  if (lastTraversedEdgeKey && edgeAccumulator.has(lastTraversedEdgeKey)) {
    edgeAccumulator.get(lastTraversedEdgeKey)!.isCurrent = true;
  }

  mapEdges.push(...edgeAccumulator.values());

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
    loops: allLoops,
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
