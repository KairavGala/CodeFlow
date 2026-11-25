/**
 * CodeFlow — Decision & Branch Visualiser (M7)
 * 
 * Visualizes if/else condition evaluation, truthy/falsy semantics,
 * and active vs skipped branch paths grounded in real recorded events.
 */

import React from 'react';
import { VisualDecision } from '../../visualisation/types.js';
import { GitBranch, Check, X, ArrowRight, CornerDownRight, History } from 'lucide-react';

interface DecisionVisualiserProps {
  decision: VisualDecision | null;
  history: VisualDecision[];
  onJumpToStep?: (step: number) => void;
}

export const DecisionVisualiser: React.FC<DecisionVisualiserProps> = ({
  decision,
  history,
  onJumpToStep
}) => {
  if (!decision && history.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: '#64748b',
          fontSize: '12px',
          gap: '8px',
          padding: '24px'
        }}
      >
        <GitBranch size={28} color="#334155" />
        <div>No branching decisions recorded yet.</div>
        <div style={{ fontSize: '11px', color: '#475569' }}>
          Run code with an <code>if/else</code> statement to observe condition evaluations.
        </div>
      </div>
    );
  }

  const active = decision ?? history[history.length - 1];
  const isTrue = active.evaluatedValue === true;
  const isFalse = active.evaluatedValue === false;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: '12px',
        padding: '12px',
        overflowY: 'auto'
      }}
    >
      {/* 1. Header with Line Badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '6px',
              backgroundColor: '#0c2238',
              border: '1px solid #0284c7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <GitBranch size={13} color="#38bdf8" />
          </div>
          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#f1f5f9' }}>
              Condition & Branch Decision
            </div>
            <div style={{ fontSize: '10.5px', color: '#64748b' }}>
              Evaluated at Line {active.line} · Step {active.stepIndex + 1}
            </div>
          </div>
        </div>

        {active.isCurrent && (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: '#064e3b',
              color: '#34d399',
              border: '1px solid #059669',
              letterSpacing: '0.04em'
            }}
          >
            ACTIVE EVALUATION
          </span>
        )}
      </div>

      {/* 2. Condition Evaluation Hero Box */}
      <div
        style={{
          backgroundColor: '#070b14',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          padding: '12px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Evaluated Condition
        </div>
        <div
          style={{
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#38bdf8',
            backgroundColor: '#0d1526',
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #1e3a5f',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span>{active.conditionText}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ArrowRight size={13} color="#64748b" />
            <span
              style={{
                fontWeight: 700,
                color: isTrue ? '#10b981' : '#f87171',
                backgroundColor: isTrue ? '#064e3b' : '#450a0a',
                border: `1px solid ${isTrue ? '#059669' : '#991b1b'}`,
                padding: '2px 8px',
                borderRadius: '4px'
              }}
            >
              {String(active.evaluatedValue)}
            </span>
          </div>
        </div>
        <div style={{ fontSize: '11.5px', color: '#cbd5e1', lineHeight: 1.4 }}>
          {active.description}
        </div>
      </div>

      {/* 3. Branch Paths Split Representation */}
      <div style={{ display: 'flex', gap: '10px' }}>
        {/* TRUE Branch (If) */}
        <div
          style={{
            flex: 1,
            backgroundColor: isTrue ? '#081c15' : '#090d16',
            border: `1px ${isTrue ? 'solid #10b981' : 'dashed #1e293b'}`,
            borderRadius: '8px',
            padding: '10px 12px',
            opacity: isTrue ? 1 : 0.45,
            transition: 'all 0.2s ease',
            position: 'relative'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Check size={14} color={isTrue ? '#10b981' : '#64748b'} />
              <span style={{ fontSize: '11.5px', fontWeight: 600, color: isTrue ? '#34d399' : '#64748b' }}>
                True Branch (if)
              </span>
            </div>
            {isTrue && (
              <span
                style={{
                  fontSize: '9.5px',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  padding: '1px 6px',
                  borderRadius: '3px',
                  fontWeight: 600
                }}
              >
                EXECUTED
              </span>
            )}
          </div>
          <div style={{ fontSize: '11px', color: isTrue ? '#a7f3d0' : '#475569' }}>
            {isTrue
              ? 'Condition satisfied. Statements inside the if block are evaluated.'
              : 'Skipped. Condition evaluated to false.'}
          </div>
        </div>

        {/* FALSE Branch (Else) */}
        <div
          style={{
            flex: 1,
            backgroundColor: isFalse ? '#1a0b12' : '#090d16',
            border: `1px ${isFalse ? 'solid #ef4444' : 'dashed #1e293b'}`,
            borderRadius: '8px',
            padding: '10px 12px',
            opacity: isFalse ? 1 : 0.45,
            transition: 'all 0.2s ease',
            position: 'relative'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <X size={14} color={isFalse ? '#ef4444' : '#64748b'} />
              <span style={{ fontSize: '11.5px', fontWeight: 600, color: isFalse ? '#f87171' : '#64748b' }}>
                False Branch (else)
              </span>
            </div>
            {isFalse && (
              <span
                style={{
                  fontSize: '9.5px',
                  backgroundColor: '#b91c1c',
                  color: '#ffffff',
                  padding: '1px 6px',
                  borderRadius: '3px',
                  fontWeight: 600
                }}
              >
                EXECUTED
              </span>
            )}
          </div>
          <div style={{ fontSize: '11px', color: isFalse ? '#fca5a5' : '#475569' }}>
            {isFalse
              ? 'Condition failed. Execution transferred to the else fallback branch.'
              : 'Skipped. The condition branch was taken.'}
          </div>
        </div>
      </div>

      {/* 4. Decision History Trail */}
      {history.length > 1 && (
        <div style={{ marginTop: '4px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              fontWeight: 600,
              color: '#94a3b8',
              marginBottom: '6px'
            }}
          >
            <History size={12} />
            <span>Decision Timeline ({history.length} evaluated)</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {history.map((h, i) => (
              <button
                key={`dec-${h.stepIndex}-${i}`}
                onClick={() => onJumpToStep?.(h.stepIndex)}
                title="Click to jump to this decision step"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 8px',
                  backgroundColor: h.stepIndex === active.stepIndex ? '#172554' : '#0c1322',
                  border: `1px solid ${h.stepIndex === active.stepIndex ? '#3b82f6' : '#1e293b'}`,
                  borderRadius: '5px',
                  cursor: 'pointer',
                  fontSize: '11px',
                  color: '#cbd5e1',
                  textAlign: 'left'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CornerDownRight size={11} color="#64748b" />
                  <span style={{ fontFamily: 'monospace', color: '#93c5fd' }}>
                    {h.conditionText}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 600,
                      color: h.evaluatedValue ? '#34d399' : '#f87171'
                    }}
                  >
                    {String(h.evaluatedValue)}
                  </span>
                  <span style={{ fontSize: '10px', color: '#64748b' }}>
                    Step {h.stepIndex + 1}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
