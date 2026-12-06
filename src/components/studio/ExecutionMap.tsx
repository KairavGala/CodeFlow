/**
 * CodeFlow — Unified Execution Map
 *
 * Interactive statement progression map visualizing sequence order,
 * execution counts, category signals, and the active instruction step.
 */

import React from 'react';
import { VisualExecutionMap } from '../../visualisation/types.js';
import { Compass, Play, CheckCircle2 } from 'lucide-react';

interface ExecutionMapProps {
  map: VisualExecutionMap;
  onJumpToStep?: (step: number) => void;
}

const CATEGORY_STYLES: Record<string, { dot: string; label: string; border: string; bg: string }> = {
  control: { dot: '#38bdf8', label: '#7dd3fc', border: 'rgba(56, 189, 248, 0.25)', bg: 'rgba(56, 189, 248, 0.05)' },
  variable: { dot: '#4cc38a', label: '#6ee7b7', border: 'rgba(76, 195, 138, 0.25)', bg: 'rgba(76, 195, 138, 0.05)' },
  function: { dot: '#a78bfa', label: '#c4b5fd', border: 'rgba(167, 139, 250, 0.25)', bg: 'rgba(167, 139, 250, 0.05)' },
  loop: { dot: '#e5a93b', label: '#f3c669', border: 'rgba(229, 169, 59, 0.25)', bg: 'rgba(229, 169, 59, 0.05)' },
  output: { dot: '#22d3ee', label: '#67e8f9', border: 'rgba(34, 211, 238, 0.25)', bg: 'rgba(34, 211, 238, 0.05)' },
  error: { dot: '#e5484d', label: '#f8898c', border: 'rgba(229, 72, 77, 0.35)', bg: 'rgba(229, 72, 77, 0.08)' }
};

export const ExecutionMap: React.FC<ExecutionMapProps> = ({ map, onJumpToStep }) => {
  if (map.nodes.length === 0) {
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
        <Compass size={24} strokeWidth={1.5} color="var(--text-muted)" />
        <div style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Execution map ready</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Run the program to inspect executed lines and frequency counts
        </div>
      </div>
    );
  }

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
      {/* 1. Header with Legend */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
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
            <Compass size={15} strokeWidth={1.5} color="var(--accent-cyan)" />
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
              Execution map
            </div>
            <div className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {map.nodes.length} statement nodes
            </div>
          </div>
        </div>

        {/* Category Legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11px', color: 'var(--text-secondary)' }}>
          {[
            { label: 'Control', color: CATEGORY_STYLES.control.dot },
            { label: 'Variable', color: CATEGORY_STYLES.variable.dot },
            { label: 'Function', color: CATEGORY_STYLES.function.dot },
            { label: 'Loop', color: CATEGORY_STYLES.loop.dot }
          ].map((item) => (
            <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span
                aria-hidden="true"
                style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: item.color }}
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 2. Interactive Statement Progression Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(136px, 1fr))',
          gap: '8px',
          backgroundColor: 'var(--bg-canvas)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '10px',
          padding: '12px'
        }}
      >
        {map.nodes.map((node) => {
          const styleTokens = CATEGORY_STYLES[node.category] || CATEGORY_STYLES.control;
          const isCurrent = node.isCurrent;
          const isCompleted = node.state === 'completed';
          const firstStep = node.stepIndices[0] ?? 0;

          return (
            <button
              type="button"
              key={node.id}
              onClick={() => onJumpToStep?.(firstStep)}
              title={`Line ${node.line} (executed ${node.executionCount} times). Click to jump`}
              className="cf-btn"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                padding: '8px 10px',
                borderRadius: '8px',
                backgroundColor: isCurrent
                  ? 'var(--bg-surface-active)'
                  : isCompleted
                  ? styleTokens.bg
                  : 'var(--bg-panel)',
                borderTop: `1px solid ${
                  isCurrent
                    ? 'var(--accent-cyan)'
                    : isCompleted
                    ? styleTokens.border
                    : 'var(--border-subtle)'
                }`,
                borderRight: `1px solid ${
                  isCurrent
                    ? 'var(--accent-cyan)'
                    : isCompleted
                    ? styleTokens.border
                    : 'var(--border-subtle)'
                }`,
                borderBottom: `1px solid ${
                  isCurrent
                    ? 'var(--accent-cyan)'
                    : isCompleted
                    ? styleTokens.border
                    : 'var(--border-subtle)'
                }`,
                borderLeft: `3px solid ${isCurrent ? 'var(--accent-cyan)' : styleTokens.dot}`,
                cursor: 'pointer',
                textAlign: 'left',
                boxShadow: isCurrent ? 'var(--highlight-top)' : 'none'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  className="tabular-nums"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 500,
                    color: isCurrent ? 'var(--text-primary)' : styleTokens.label
                  }}
                >
                  {node.label}
                </span>

                {isCurrent ? (
                  <Play size={11} strokeWidth={1.75} color="var(--accent-cyan)" fill="var(--accent-cyan)" />
                ) : isCompleted ? (
                  <CheckCircle2 size={11} strokeWidth={1.75} color="var(--accent-emerald)" />
                ) : null}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px' }}>
                <span style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                  {node.category}
                </span>
                <span
                  className="tabular-nums"
                  style={{
                    color: node.executionCount > 0 ? 'var(--text-secondary)' : 'var(--text-muted)',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  {node.executionCount}x
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
