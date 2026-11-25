/**
 * CodeFlow — Context-Aware AI Quick Actions Bar
 * 
 * Inspects active runtime state and dynamically surfaces targeted questions
 * (e.g., branch decisions, variable mutations, error explanations) for 1-click tutoring.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { useAiStore } from '../../store/aiStore.js';
import {
  Sparkles,
  GitBranch,
  Variable,
  Layers,
  AlertTriangle,
  FileText,
  Play
} from 'lucide-react';
import { QuestionType } from '../../services/aiContextAdapter.js';

export const QuickActions: React.FC = () => {
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const currentEvent = useWorkspaceStore((s) => s.currentEvent);
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const error = useWorkspaceStore((s) => s.error);

  const askQuestion = useAiStore((s) => s.askQuestion);
  const isLoading = useAiStore((s) => s.isLoading);

  const hasExecuted = totalSteps > 0;
  const isBranchEvent =
    currentEvent?.type === 'branch_enter' || currentEvent?.type === 'condition_evaluate';
  const isVariableEvent =
    Boolean(currentEvent?.variable) ||
    currentEvent?.type === 'variable_init' ||
    currentEvent?.type === 'variable_reassign' ||
    currentEvent?.type === 'variable_declare';
  const isFunctionEvent =
    currentEvent?.type === 'function_call' ||
    currentEvent?.type === 'function_return' ||
    (currentSnapshot?.callStack?.length ?? 0) > 1;
  const hasError = Boolean(error || currentSnapshot?.error);

  const handleAction = (type: QuestionType) => {
    if (isLoading) return;
    askQuestion(type);
  };

  if (!hasExecuted && !hasError) {
    return (
      <div
        style={{
          padding: '8px 12px',
          borderTop: '1px solid var(--border-subtle)',
          backgroundColor: '#0a0e17',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '11px',
          color: '#64748b'
        }}
      >
        <Play size={12} color="#0284c7" />
        <span>Click <strong>Execute</strong> above to generate runtime data and unlock quick actions.</span>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: '8px 12px',
        borderTop: '1px solid var(--border-subtle)',
        backgroundColor: '#0a0e17',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px',
        alignItems: 'center'
      }}
    >
      <span
        style={{
          fontSize: '10px',
          color: '#64748b',
          textTransform: 'uppercase',
          fontWeight: 700,
          letterSpacing: '0.04em',
          marginRight: '2px'
        }}
      >
        Quick:
      </span>

      {/* 1. Explain This Step */}
      <button
        onClick={() => handleAction('step')}
        disabled={isLoading || !hasExecuted}
        title="Explain what happens at this exact execution step"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          backgroundColor: '#131b2e',
          color: '#38bdf8',
          border: '1px solid #1e3a5f',
          borderRadius: '4px',
          padding: '3px 8px',
          fontSize: '11px',
          fontWeight: 500,
          cursor: isLoading ? 'not-allowed' : 'pointer'
        }}
      >
        <Sparkles size={11} />
        <span>Explain Step</span>
      </button>

      {/* 2. Explain Error (High Priority if Error Active) */}
      {hasError && (
        <button
          onClick={() => handleAction('error')}
          disabled={isLoading}
          title="Explain the cause of this runtime error and how to fix it"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            backgroundColor: '#261217',
            color: '#fb7185',
            border: '1px solid #881337',
            borderRadius: '4px',
            padding: '3px 8px',
            fontSize: '11px',
            fontWeight: 600,
            cursor: isLoading ? 'not-allowed' : 'pointer'
          }}
        >
          <AlertTriangle size={11} />
          <span>Explain Error</span>
        </button>
      )}

      {/* 3. Why Did This Branch Execute? */}
      {isBranchEvent && (
        <button
          onClick={() => handleAction('branch')}
          disabled={isLoading}
          title="Explain condition evaluation and branching decision"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            backgroundColor: '#1a1829',
            color: '#c084fc',
            border: '1px solid #4c1d95',
            borderRadius: '4px',
            padding: '3px 8px',
            fontSize: '11px',
            fontWeight: 500,
            cursor: isLoading ? 'not-allowed' : 'pointer'
          }}
        >
          <GitBranch size={11} />
          <span>Why this branch?</span>
        </button>
      )}

      {/* 4. Explain Variable Change */}
      {isVariableEvent && (
        <button
          onClick={() => handleAction('variable')}
          disabled={isLoading}
          title={`Explain what changed with ${currentEvent?.variable || 'variable'}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            backgroundColor: '#10221c',
            color: '#34d399',
            border: '1px solid #064e3b',
            borderRadius: '4px',
            padding: '3px 8px',
            fontSize: '11px',
            fontWeight: 500,
            cursor: isLoading ? 'not-allowed' : 'pointer'
          }}
        >
          <Variable size={11} />
          <span>Variable change</span>
        </button>
      )}

      {/* 5. Explain Function Call */}
      {isFunctionEvent && (
        <button
          onClick={() => handleAction('function')}
          disabled={isLoading}
          title="Explain active function invocation and stack frames"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            backgroundColor: '#261e12',
            color: '#fbbf24',
            border: '1px solid #78350f',
            borderRadius: '4px',
            padding: '3px 8px',
            fontSize: '11px',
            fontWeight: 500,
            cursor: isLoading ? 'not-allowed' : 'pointer'
          }}
        >
          <Layers size={11} />
          <span>Explain call</span>
        </button>
      )}

      {/* 6. Summarise Entire Execution */}
      <button
        onClick={() => handleAction('summary')}
        disabled={isLoading || !hasExecuted}
        title="Summarise the entire program execution and data flow"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          backgroundColor: '#161922',
          color: '#94a3b8',
          border: '1px solid #2d3748',
          borderRadius: '4px',
          padding: '3px 8px',
          fontSize: '11px',
          fontWeight: 500,
          cursor: isLoading ? 'not-allowed' : 'pointer'
        }}
      >
        <FileText size={11} />
        <span>Summarise</span>
      </button>
    </div>
  );
};
