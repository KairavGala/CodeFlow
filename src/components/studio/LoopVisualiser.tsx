/**
 * CodeFlow — Loop & Iteration Visualiser
 *
 * Visualises loop execution: initialization, iteration counter,
 * condition evaluation, body repetition, variable update, and termination.
 */

import React, { useEffect, useState } from 'react';
import { VisualLoop } from '../../visualisation/types.js';
import { formatRuntimeValue } from '../../utils/formatTelemetry.js';
import { Repeat, ArrowRight, Play, RotateCw } from 'lucide-react';

interface LoopVisualiserProps {
  loop: VisualLoop | null;
  loops?: VisualLoop[];
  onJumpToStep?: (step: number) => void;
}

export const LoopVisualiser: React.FC<LoopVisualiserProps> = ({ loop, loops = [], onJumpToStep }) => {
  const [pinnedLine, setPinnedLine] = useState<number | null>(null);

  // When active loop changes during playback, clear manual pin unless user chose another existing loop
  useEffect(() => {
    setPinnedLine(null);
  }, [loop?.line]);

  const availableLoops = loops.length > 0 ? loops : loop ? [loop] : [];
  const displayedLoop =
    (pinnedLine !== null ? availableLoops.find((l) => l.line === pinnedLine) : undefined) ??
    loop ??
    availableLoops[0] ??
    null;

  if (!displayedLoop) {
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
        <Repeat size={24} strokeWidth={1.5} color="var(--text-muted)" />
        <div style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>No active loop iterations</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Execute a <code className="font-mono">for</code> or <code className="font-mono">while</code> loop to inspect each cycle
        </div>
      </div>
    );
  }

  const STAGES = [
    { key: 'init', label: '1. Init' },
    { key: 'condition', label: '2. Condition' },
    { key: 'body', label: '3. Body' },
    { key: 'update', label: '4. Update' }
  ];

  const loopTitle = displayedLoop.loopType === 'while' ? 'While loop' : 'For loop';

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
      {/* Multi-loop Switcher when 2+ independent loops ran (F18) */}
      {availableLoops.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500 }}>
            Detected loops ({availableLoops.length}):
          </span>
          {availableLoops.map((item) => {
            const isSelected = item.line === displayedLoop.line;
            const isActiveNow = loop?.line === item.line && !item.isTerminated;
            return (
              <button
                type="button"
                key={`loop-line-${item.line}`}
                onClick={() => setPinnedLine(item.line)}
                aria-pressed={isSelected}
                className="cf-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  backgroundColor: isSelected ? 'rgba(229, 169, 59, 0.14)' : 'var(--bg-canvas)',
                  border: `1px solid ${isSelected ? 'rgba(229, 169, 59, 0.45)' : 'var(--border-subtle)'}`,
                  color: isSelected ? '#f3c669' : 'var(--text-secondary)',
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer'
                }}
              >
                <span>{item.loopType === 'while' ? 'While' : 'For'} L{item.line}</span>
                <span>({item.totalIterationsSoFar}x)</span>
                {isActiveNow && <span style={{ color: 'var(--accent-emerald)' }}>●</span>}
              </button>
            );
          })}
        </div>
      )}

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
            <Repeat size={15} strokeWidth={1.5} color="var(--accent-amber)" />
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
              {loopTitle}
            </div>
            <div className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              L{displayedLoop.line} · {displayedLoop.totalIterationsSoFar} {displayedLoop.totalIterationsSoFar === 1 ? 'iteration' : 'iterations'} completed
            </div>
          </div>
        </div>

        <span className={`badge ${displayedLoop.isTerminated ? 'badge-neutral' : 'badge-amber'}`}>
          {displayedLoop.isTerminated ? 'Terminated' : `Iteration ${displayedLoop.currentIteration}`}
        </span>
      </div>

      {/* 2. Loop Cycle Stages */}
      <div
        style={{
          backgroundColor: 'var(--bg-canvas)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '10px',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Loop stage
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {STAGES.map((s, idx) => {
            const isCurrentStage = displayedLoop.stage === s.key;
            return (
              <React.Fragment key={s.key}>
                <div
                  style={{
                    flex: '1 1 70px',
                    padding: '8px 6px',
                    borderRadius: '8px',
                    textAlign: 'center',
                    fontSize: '12px',
                    fontWeight: isCurrentStage ? 500 : 400,
                    backgroundColor: isCurrentStage ? 'rgba(229, 169, 59, 0.14)' : 'var(--bg-panel)',
                    border: `1px solid ${isCurrentStage ? 'rgba(229, 169, 59, 0.45)' : 'var(--border-subtle)'}`,
                    color: isCurrentStage ? '#f3c669' : 'var(--text-muted)'
                  }}
                >
                  {s.label}
                </div>
                {idx < STAGES.length - 1 && (
                  <ArrowRight size={13} strokeWidth={1.5} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 3. Loop Variable & Condition */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <div
          style={{
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Loop variable</div>
          {displayedLoop.indexVariable ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--accent-cyan)', fontWeight: 500 }}>
                {displayedLoop.indexVariable.name}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>=</span>
              <span className="badge badge-cyan" style={{ fontSize: '12px' }}>
                {displayedLoop.indexVariable.value !== undefined ? formatRuntimeValue(displayedLoop.indexVariable.value) : 'undefined'}
              </span>
            </div>
          ) : (
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              No single index variable tracked
            </div>
          )}
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Condition</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: 'var(--text-primary)' }}>
              {displayedLoop.conditionText || 'condition'}
            </span>
            <ArrowRight size={12} strokeWidth={1.5} color="var(--text-muted)" />
            <span
              style={{
                fontSize: '12px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 500,
                color: displayedLoop.conditionResult ? 'var(--accent-emerald)' : 'var(--accent-rose)'
              }}
            >
              {String(displayedLoop.conditionResult ?? true)}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Iteration History (scoped to displayedLoop.line with scroll affordance) */}
      {displayedLoop.iterationHistory.length > 0 && (
        <div>
          <div
            style={{
              fontSize: '12px',
              fontWeight: 500,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <RotateCw size={13} strokeWidth={1.5} />
              <span className="tabular-nums">
                Recorded iterations for L{displayedLoop.line} ({displayedLoop.iterationHistory.length})
              </span>
            </span>
            {displayedLoop.iterationHistory.length > 6 && (
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Scroll list to inspect all cycles
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '6px',
              maxHeight: '132px',
              overflowY: 'auto',
              paddingRight: '4px'
            }}
          >
            {displayedLoop.iterationHistory.map((iter, idx) => {
              const isCurrentIter =
                iter.iteration === displayedLoop.currentIteration &&
                idx === displayedLoop.iterationHistory.length - 1;
              return (
                <button
                  type="button"
                  key={`iter-${iter.line}-${iter.stepIndex}-${idx}`}
                  onClick={() => onJumpToStep?.(iter.stepIndex)}
                  title={`Jump to L${iter.line} iteration ${iter.iteration} (Step ${iter.stepIndex + 1})`}
                  className="cf-btn tabular-nums"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    backgroundColor: isCurrentIter ? 'rgba(229, 169, 59, 0.14)' : 'var(--bg-canvas)',
                    border: `1px solid ${isCurrentIter ? 'rgba(229, 169, 59, 0.5)' : 'var(--border-subtle)'}`,
                    borderRadius: '6px',
                    color: isCurrentIter ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontSize: '11.5px',
                    fontFamily: 'var(--font-mono)',
                    cursor: 'pointer'
                  }}
                >
                  <Play
                    size={10}
                    strokeWidth={1.5}
                    color={isCurrentIter ? 'var(--accent-amber)' : 'var(--text-muted)'}
                    fill={isCurrentIter ? 'var(--accent-amber)' : 'var(--text-muted)'}
                  />
                  <span>Iter {iter.iteration}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
