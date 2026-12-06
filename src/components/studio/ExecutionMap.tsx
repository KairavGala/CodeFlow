/**
 * CodeFlow — Unified Execution Map
 *
 * Interactive statement progression map visualizing sequence order,
 * execution counts, category signals, and the active instruction step.
 */

import React from 'react';
import { VisualExecutionMap } from '../../visualisation/types.js';
import { SEMANTIC_TOKENS, SemanticToken } from '../../styles/semanticTokens.js';
import { Compass, Play, CheckCircle2 } from 'lucide-react';

interface ExecutionMapProps {
  map: VisualExecutionMap;
  onJumpToStep?: (step: number) => void;
}

const CATEGORY_STYLES: Record<string, SemanticToken> = {
  control: SEMANTIC_TOKENS.control,
  variable: SEMANTIC_TOKENS.variable,
  function: SEMANTIC_TOKENS.function,
  loop: SEMANTIC_TOKENS.loop,
  output: SEMANTIC_TOKENS.console,
  error: SEMANTIC_TOKENS.error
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11px', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
          {[
            { label: 'Variable', color: CATEGORY_STYLES.variable.dot },
            { label: 'Function', color: CATEGORY_STYLES.function.dot },
            { label: 'Loop', color: CATEGORY_STYLES.loop.dot },
            { label: 'Output', color: CATEGORY_STYLES.output.dot },
            { label: 'Control', color: CATEGORY_STYLES.control.dot }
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
                border: `1px solid ${
                  isCurrent
                    ? 'var(--accent-cyan)'
                    : isCompleted
                    ? styleTokens.border
                    : 'var(--border-subtle)'
                }`,
                cursor: 'pointer',
                textAlign: 'left',
                boxShadow: isCurrent ? 'var(--highlight-top)' : 'none'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <span
                  className="tabular-nums"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 500,
                    color: isCurrent ? 'var(--text-primary)' : styleTokens.text
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      backgroundColor: isCurrent ? 'var(--accent-cyan)' : styleTokens.dot,
                      flexShrink: 0
                    }}
                  />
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
