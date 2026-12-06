/**
 * CodeFlow — Context-Aware Quick Actions Bar
 *
 * Inspects active runtime state and dynamically surfaces targeted questions
 * for 1-click local deterministic tutoring.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { useAiStore } from '../../store/aiStore.js';
import {
  MessageSquareCode,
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
          backgroundColor: 'var(--bg-subtle)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '11.5px',
          color: 'var(--text-muted)'
        }}
      >
        <Play size={12} strokeWidth={1.5} color="var(--accent-cyan)" />
        <span>Execute code to unlock quick explanations</span>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: '8px 12px',
        borderTop: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-subtle)',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px',
        alignItems: 'center'
      }}
    >
      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500, marginRight: '2px' }}>
        Quick
      </span>

      <button
        type="button"
        onClick={() => handleAction('step')}
        disabled={isLoading || !hasExecuted}
        title="Explain this step"
        className="cf-btn"
        style={quickBtnStyle('cyan', isLoading)}
      >
        <MessageSquareCode size={12} strokeWidth={1.5} />
        <span>Explain step</span>
      </button>

      {hasError && (
        <button
          type="button"
          onClick={() => handleAction('error')}
          disabled={isLoading}
          title="Explain this runtime error"
          className="cf-btn"
          style={quickBtnStyle('rose', isLoading)}
        >
          <AlertTriangle size={12} strokeWidth={1.5} />
          <span>Explain error</span>
        </button>
      )}

      {isBranchEvent && (
        <button
          type="button"
          onClick={() => handleAction('branch')}
          disabled={isLoading}
          title="Explain branch condition"
          className="cf-btn"
          style={quickBtnStyle('purple', isLoading)}
        >
          <GitBranch size={12} strokeWidth={1.5} />
          <span>Why this branch?</span>
        </button>
      )}

      {isVariableEvent && (
        <button
          type="button"
          onClick={() => handleAction('variable')}
          disabled={isLoading}
          title={`Explain ${currentEvent?.variable || 'variable'} update`}
          className="cf-btn"
          style={quickBtnStyle('emerald', isLoading)}
        >
          <Variable size={12} strokeWidth={1.5} />
          <span>Variable change</span>
        </button>
      )}

      {isFunctionEvent && (
        <button
          type="button"
          onClick={() => handleAction('function')}
          disabled={isLoading}
          title="Explain active function stack"
          className="cf-btn"
          style={quickBtnStyle('amber', isLoading)}
        >
          <Layers size={12} strokeWidth={1.5} />
          <span>Explain call</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => handleAction('summary')}
        disabled={isLoading || !hasExecuted}
        title="Summarise program execution"
        className="cf-btn"
        style={quickBtnStyle('neutral', isLoading)}
      >
        <FileText size={12} strokeWidth={1.5} />
        <span>Summarise</span>
      </button>
    </div>
  );
};

function quickBtnStyle(tone: 'cyan' | 'rose' | 'purple' | 'emerald' | 'amber' | 'neutral', disabled: boolean): React.CSSProperties {
  const toneColors: Record<typeof tone, string> = {
    cyan: '#7dd3fc',
    rose: '#f8898c',
    purple: '#c4b5fd',
    emerald: '#6ee7b7',
    amber: '#f3c669',
    neutral: 'var(--text-secondary)'
  };

  return {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    height: '26px',
    backgroundColor: 'var(--bg-surface-active)',
    color: toneColors[tone],
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    padding: '0 8px',
    fontSize: '11.5px',
    fontWeight: 500,
    cursor: disabled ? 'not-allowed' : 'pointer',
    whiteSpace: 'nowrap'
  };
}
