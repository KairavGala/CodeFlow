/**
 * CodeFlow — Decision & Branch Visualiser
 *
 * Visualises if/else condition evaluation, truthy/falsy semantics,
 * and active vs skipped branch paths grounded in recorded events.
 */

import React from 'react';
import { VisualDecision } from '../../visualisation/types.js';
import { formatTelemetryText } from '../../utils/formatTelemetry.js';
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
          color: 'var(--text-muted)',
          fontSize: '12px',
          gap: '8px',
          padding: '24px'
        }}
      >
        <GitBranch size={24} strokeWidth={1.5} color="var(--text-muted)" />
        <div style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>No branch decisions yet</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Run code with an <code className="font-mono">if/else</code> block to trace condition evaluations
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
        padding: '16px',
        overflowY: 'auto'
      }}
    >
      {/* 1. Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-surface-active)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <GitBranch size={15} strokeWidth={1.5} color="var(--accent-cyan)" />
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
              Condition & branch decision
            </div>
            <div className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              L{active.line} · Step {active.stepIndex + 1}
            </div>
          </div>
        </div>

        {active.isCurrent && (
          <span className="badge badge-emerald">Active step</span>
        )}
      </div>

      {/* 2. Evaluated Condition Box */}
      <div
        style={{
          backgroundColor: 'var(--bg-canvas)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '10px',
          padding: '12px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Evaluated condition
        </div>
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '13.5px',
            color: 'var(--accent-cyan)',
            backgroundColor: 'var(--bg-panel)',
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
          }}
        >
          <span>{active.conditionText}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <ArrowRight size={14} strokeWidth={1.5} color="var(--text-muted)" />
            <span className={`badge ${isTrue ? 'badge-emerald' : 'badge-neutral'}`} style={{ fontSize: '12px' }}>
              {String(active.evaluatedValue)}
            </span>
          </div>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          {formatTelemetryText(active.description)}
        </div>
      </div>

      {/* 3. True / False Branch Paths (F11 contrast + F16 neutral/emerald taken state) */}
      <div className="decision-branches" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <div
          style={{
            flex: '1 1 200px',
            backgroundColor: isTrue ? 'rgba(76, 195, 138, 0.08)' : 'var(--bg-canvas)',
            border: `1px solid ${isTrue ? 'rgba(76, 195, 138, 0.45)' : 'var(--border-subtle)'}`,
            borderRadius: '10px',
            padding: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Check size={14} strokeWidth={1.75} color={isTrue ? 'var(--accent-emerald)' : 'var(--text-muted)'} />
              <span style={{ fontSize: '12px', fontWeight: 500, color: isTrue ? '#6ee7b7' : 'var(--text-secondary)' }}>
                Truthy path (then)
              </span>
            </div>
            {isTrue && <span className="badge badge-emerald">Taken</span>}
          </div>
          <div style={{ fontSize: '12px', color: isTrue ? 'var(--text-primary)' : 'var(--text-muted)', lineHeight: 1.45 }}>
            {isTrue
              ? 'Condition passed — statements inside the matching block execute'
              : 'Skipped — condition evaluated falsy'}
          </div>
        </div>

        <div
          style={{
            flex: '1 1 200px',
            backgroundColor: isFalse ? 'rgba(76, 195, 138, 0.06)' : 'var(--bg-canvas)',
            border: `1px solid ${isFalse ? 'rgba(76, 195, 138, 0.4)' : 'var(--border-subtle)'}`,
            borderRadius: '10px',
            padding: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <X size={14} strokeWidth={1.75} color={isFalse ? 'var(--accent-emerald)' : 'var(--text-muted)'} />
              <span style={{ fontSize: '12px', fontWeight: 500, color: isFalse ? '#6ee7b7' : 'var(--text-secondary)' }}>
                Falsy path (else / skip)
              </span>
            </div>
            {isFalse && <span className="badge badge-emerald">Taken</span>}
          </div>
          <div style={{ fontSize: '12px', color: isFalse ? 'var(--text-primary)' : 'var(--text-muted)', lineHeight: 1.45 }}>
            {isFalse
              ? 'Condition was falsy — control moved to the else branch or next statement'
              : 'Skipped — the truthy path was taken'}
          </div>
        </div>
      </div>

      {/* 4. Decision Timeline */}
      {history.length > 1 && (
        <div style={{ marginTop: '4px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              fontSize: '12px',
              fontWeight: 500,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
              flexWrap: 'wrap'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <History size={13} strokeWidth={1.5} />
              <span className="tabular-nums">Decision history ({history.length})</span>
            </span>
            {history.length > 4 && (
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>
                Scroll list to inspect earlier decisions
              </span>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
            {history.map((h, i) => {
              const isSelected = h.stepIndex === active.stepIndex;
              return (
                <button
                  type="button"
                  key={`dec-${h.stepIndex}-${i}`}
                  onClick={() => onJumpToStep?.(h.stepIndex)}
                  title="Jump to this decision step"
                  className="cf-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    backgroundColor: isSelected ? 'var(--bg-surface-active)' : 'var(--bg-canvas)',
                    border: `1px solid ${isSelected ? 'var(--accent-cyan)' : 'var(--border-subtle)'}`,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CornerDownRight size={12} strokeWidth={1.5} color="var(--text-muted)" />
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                      {h.conditionText}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 500,
                        color: h.evaluatedValue ? 'var(--accent-emerald)' : 'var(--text-secondary)'
                      }}
                    >
                      {String(h.evaluatedValue)}
                    </span>
                    <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      Step {h.stepIndex + 1}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
