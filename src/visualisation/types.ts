/**
 * CodeFlow — Universal Visual State Types (M7)
 * 
 * Formal typed models for the Visual Learning Engine.
 * Reconstructed deterministically from recorded M3 ExecutionSession,
 * snapshots, and events at any historical step.
 */

import { ExecutionEvent, ExecutionEventType } from '../engine/types/events.js';
import { SourcePosition } from '../engine/types/ast.js';

export type NodeExecutionState = 'pending' | 'executing' | 'completed' | 'skipped' | 'error';

export type VisualNodeType =
  | 'start'
  | 'declaration'
  | 'assignment'
  | 'condition'
  | 'branch_true'
  | 'branch_false'
  | 'loop_head'
  | 'loop_body'
  | 'loop_update'
  | 'function_decl'
  | 'function_call'
  | 'function_return'
  | 'console'
  | 'expression'
  | 'heap_mutate'
  | 'complete'
  | 'error';

export interface ExecutionNode {
  id: string;
  type: VisualNodeType;
  label: string;
  sublabel?: string;
  line: number;
  column?: number;
  state: NodeExecutionState;
  executionCount: number;
  isCurrent: boolean;
  lastStepIndex: number;
  eventIds: string[];
}

export interface VisualDecision {
  conditionText: string;
  evaluatedValue: boolean | null;
  activeBranch: 'true' | 'false' | null;
  line: number;
  stepIndex: number;
  leftOperand?: string;
  rightOperand?: string;
  operator?: string;
  description: string;
  isCurrent: boolean;
}

export interface VisualLoop {
  loopType: 'for' | 'while';
  line: number;
  currentIteration: number;
  totalIterationsSoFar: number;
  stage: 'init' | 'condition' | 'body' | 'update' | 'terminated';
  indexVariable?: {
    name: string;
    value: any;
    oldValue?: any;
  };
  conditionText?: string;
  conditionResult?: boolean;
  isTerminated: boolean;
  iterationHistory: Array<{
    iteration: number;
    stepIndex: number;
    value?: any;
    line: number;
  }>;
}

export interface VisualFunctionFrame {
  frameId: string;
  functionName: string;
  callSiteLine?: number;
  stepIndex?: number;
  depth: number;
  parameters: Record<string, any>;
  argumentsList?: any[];
  localVariables: Record<string, any>;
  returnValue?: any;
  isReturning: boolean;
  isCurrent: boolean;
}

export interface VisualRecursionNode {
  id: string;
  parentId: string | null;
  functionName: string;
  depth: number;
  args: any[] | Record<string, any>;
  returnValue?: any;
  status: 'active' | 'returning' | 'completed';
  stepIndex: number;
}

export interface VisualVariable {
  name: string;
  scopeId: string;
  scopeName: string;
  kind: 'let' | 'const' | 'var';
  state: 'uninitialized' | 'initialized';
  value: any;
  oldValue?: any;
  isChangedAtCurrentStep: boolean;
  changeType?: 'declared' | 'initialized' | 'reassigned';
  pointsToHeapId?: string;
}

export interface VisualHeapEntity {
  id: string;
  type: 'object' | 'array';
  properties: Record<string, any>;
  elements?: any[];
  referencingVariables: string[];
  isMutatedAtCurrentStep: boolean;
  mutatedKey?: string | number;
  oldValue?: any;
  newValue?: any;
}

export interface VisualReferenceConnection {
  id: string;
  fromVariable: string;
  fromScopeName: string;
  toHeapId: string;
  isShared: boolean;
  isTargetMutated: boolean;
}

export interface VisualExecutionMapNode {
  id: string;
  line: number;
  label: string;
  codeSnippet?: string;
  category: 'control' | 'variable' | 'function' | 'loop' | 'output' | 'error';
  state: NodeExecutionState;
  executionCount: number;
  isCurrent: boolean;
  stepIndices: number[];
}

export interface VisualExecutionMapEdge {
  id: string;
  fromId: string;
  toId: string;
  type: 'sequence' | 'branch_true' | 'branch_false' | 'loop_back' | 'call' | 'return';
  isTraversed: boolean;
  isCurrent: boolean;
}

export interface VisualExecutionMap {
  nodes: VisualExecutionMapNode[];
  edges: VisualExecutionMapEdge[];
  currentNodeId: string | null;
}

export interface VisualAiQuickAction {
  label: string;
  questionType: 'step' | 'branch' | 'variable' | 'function' | 'error' | 'summary' | 'custom';
  prompt?: string;
  badge?: string;
}

export interface VisualAiContext {
  visualSummary: string;
  activeConcept: string;
  suggestedActions: VisualAiQuickAction[];
}

export interface VisualState {
  stepIndex: number;
  totalSteps: number;
  status: 'idle' | 'running' | 'completed' | 'error';
  activeLocation: SourcePosition | null;
  currentEvent: ExecutionEvent | null;

  // 1. Control Flow & Nodes
  nodes: ExecutionNode[];
  activeNodeId: string | null;

  // 2. Branch & Decision
  decision: VisualDecision | null;
  decisionHistory: VisualDecision[];

  // 3. Loop & Iterations
  loop: VisualLoop | null;
  loops?: VisualLoop[];

  // 4. Function Activation & Recursion
  activeFunction: VisualFunctionFrame | null;
  callStack: VisualFunctionFrame[];
  recursionTree: VisualRecursionNode[];
  isRecursive: boolean;

  // 5. Variables & Scopes
  variables: VisualVariable[];

  // 6. Memory & Heap References
  heapEntities: Record<string, VisualHeapEntity>;
  references: VisualReferenceConnection[];

  // 7. Unified Map
  executionMap: VisualExecutionMap;

  // 8. AI Learning Context
  aiContext: VisualAiContext;
}
