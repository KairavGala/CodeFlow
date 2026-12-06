/**
 * CodeFlow — Unified Execution Map (F15)
 *
 * Interactive statement progression map visualizing executed lines,
 * concise source-code snippets, frequency counts, directional control-flow
 * edges (sequence, branch, loop-back, call, return), and active step jumping.
 */

import React from 'react';
import { VisualExecutionMap, VisualExecutionMapEdge } from '../../visualisation/types.js';
import { SEMANTIC_TOKENS, SemanticToken } from '../../styles/semanticTokens.js';
import { Compass, Play, CheckCircle2, ArrowRight } from 'lucide-react';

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

const EDGE_META: Record<
  VisualExecutionMapEdge['type'],
  { label: string; color: string; dashed?: boolean }
> = {
  sequence: { label: 'next', color: '#85858b' },
  branch_true: { label: 'true branch', color: '#4cc38a' },
  branch_false: { label: 'false branch', color: '#a1a1a6', dashed: true },
  loop_back: { label: 'loop back', color: '#e5a93b', dashed: true },
  call: { label: 'call', color: '#a78bfa' },
  return: { label: 'return', color: '#6ee7b7', dashed: true }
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
          Run the program to inspect executed lines, snippets, and directional flow edges
        </div>
      </div>
    );
  }

  const nodeById = new Map(map.nodes.map((n) => [n.id, n]));
  const edgesByFromId = new Map<string, VisualExecutionMapEdge[]>();
  for (const edge of map.edges) {
    const list = edgesByFromId.get(edge.fromId) || [];
    list.push(edge);
    edgesByFromId.set(edge.fromId, list);
  }

  // Deterministic horizontal SVG graph geometry across sorted map.nodes
  const svgPaddingX = 30;
  const svgSpacingX = 68;
  const svgWidth = Math.max(240, svgPaddingX * 2 + Math.max(0, map.nodes.length - 1) * svgSpacingX);
  const svgBaselineY = 46;
  const svgHeight = 90;
  const nodeXById = new Map<string, number>();
  map.nodes.forEach((n, idx) => {
    nodeXById.set(n.id, svgPaddingX + idx * svgSpacingX);
  });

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
              {map.nodes.length} executed {map.nodes.length === 1 ? 'line' : 'lines'} · {map.edges.length} directional {map.edges.length === 1 ? 'edge' : 'edges'}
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

      {/* 2. Directional Control-Flow Graph Strip (SVG from map.edges) */}
      {map.edges.length > 0 && (
        <div
          className="cf-scroll-pane"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            padding: '10px 12px',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--text-secondary)' }}>
              Execution flow graph
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Scroll horizontally if wide · Click any line node to inspect
            </span>
          </div>

          <div style={{ overflowX: 'auto', paddingBottom: '4px' }}>
            <svg
              role="img"
              aria-label="Directional execution flow graph"
              width={svgWidth}
              height={svgHeight}
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              style={{ display: 'block', minWidth: '100%' }}
            >
              <defs>
                {(Object.keys(EDGE_META) as VisualExecutionMapEdge['type'][]).map((typeKey) => (
                  <marker
                    key={typeKey}
                    id={`map-arrow-${typeKey}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill={EDGE_META[typeKey].color} />
                  </marker>
                ))}
                <marker
                  id="map-arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                </marker>
              </defs>

              {/* Edges */}
              {map.edges.map((edge, idx) => {
                const x1 = nodeXById.get(edge.fromId);
                const x2 = nodeXById.get(edge.toId);
                if (x1 === undefined || x2 === undefined) return null;
                const meta = EDGE_META[edge.type] || EDGE_META.sequence;
                const distance = Math.abs(x2 - x1);
                const isAdjacentForward = x2 > x1 && distance <= svgSpacingX + 2 && edge.type === 'sequence';

                let pathD: string;
                if (isAdjacentForward) {
                  pathD = `M ${x1 + 14} ${svgBaselineY} L ${x2 - 16} ${svgBaselineY}`;
                } else {
                  // Curve above for forward jumps/calls, below for backward loops/returns
                  const isBackward = x2 < x1 || edge.type === 'loop_back' || edge.type === 'return';
                  const arcLift = Math.min(34, 16 + Math.round(distance / svgSpacingX) * 5 + (idx % 2) * 3);
                  const ctrlY = isBackward ? svgBaselineY + arcLift : svgBaselineY - arcLift;
                  const midX = (x1 + x2) / 2;
                  pathD = `M ${x1} ${svgBaselineY + (isBackward ? 10 : -10)} Q ${midX} ${ctrlY} ${x2} ${
                    svgBaselineY + (isBackward ? 12 : -12)
                  }`;
                }

                const strokeColor = edge.isCurrent ? '#38bdf8' : meta.color;
                return (
                  <path
                    key={edge.id}
                    d={pathD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={edge.isCurrent ? 2 : edge.isTraversed ? 1.6 : 1.1}
                    strokeOpacity={edge.isCurrent ? 1 : edge.isTraversed ? 0.85 : 0.35}
                    strokeDasharray={meta.dashed ? '4 3' : undefined}
                    markerEnd={edge.isCurrent ? 'url(#map-arrow-active)' : `url(#map-arrow-${edge.type})`}
                  >
                    <title>
                      {`${nodeById.get(edge.fromId)?.label ?? edge.fromId} → ${
                        nodeById.get(edge.toId)?.label ?? edge.toId
                      } (${meta.label})`}
                    </title>
                  </path>
                );
              })}

              {/* Graph Node Pills */}
              {map.nodes.map((node) => {
                const cx = nodeXById.get(node.id) ?? svgPaddingX;
                const styleTokens = CATEGORY_STYLES[node.category] || CATEGORY_STYLES.control;
                const firstStep = node.stepIndices[0] ?? 0;

                return (
                  <g
                    key={`svg-${node.id}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => onJumpToStep?.(firstStep)}
                  >
                    <rect
                      x={cx - 16}
                      y={svgBaselineY - 12}
                      width={32}
                      height={24}
                      rx={6}
                      fill={node.isCurrent ? '#232326' : '#19191b'}
                      stroke={node.isCurrent ? '#38bdf8' : node.state === 'completed' ? styleTokens.dot : 'rgba(237,237,237,0.18)'}
                      strokeWidth={node.isCurrent ? 1.8 : 1.1}
                    />
                    <text
                      x={cx}
                      y={svgBaselineY + 4}
                      textAnchor="middle"
                      fill={node.isCurrent ? '#ededed' : styleTokens.text}
                      fontSize="10.5"
                      fontFamily="var(--font-mono)"
                      fontWeight={node.isCurrent ? 600 : 500}
                    >
                      {node.label}
                    </text>
                    <title>
                      {node.codeSnippet ? `${node.label}: ${node.codeSnippet}` : node.label}
                    </title>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* 3. Interactive Statement Progression List with Snippets & Edge Targets */}
      <ul
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        {map.nodes.map((node) => {
          const styleTokens = CATEGORY_STYLES[node.category] || CATEGORY_STYLES.control;
          const isCurrent = node.isCurrent;
          const isCompleted = node.state === 'completed';
          const firstStep = node.stepIndices[0] ?? 0;
          const outgoingEdges = edgesByFromId.get(node.id) || [];

          return (
            <li
              key={node.id}
              style={{
                backgroundColor: isCurrent
                  ? 'var(--bg-surface-active)'
                  : isCompleted
                  ? styleTokens.bg
                  : 'var(--bg-canvas)',
                border: `1px solid ${
                  isCurrent
                    ? 'var(--accent-cyan)'
                    : isCompleted
                    ? styleTokens.border
                    : 'var(--border-subtle)'
                }`,
                borderRadius: '10px',
                padding: '8px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                boxShadow: isCurrent ? 'var(--highlight-top)' : 'none'
              }}
            >
              <button
                type="button"
                onClick={() => onJumpToStep?.(firstStep)}
                title={`Jump to ${node.label} (executed ${node.executionCount} times)`}
                className="cf-btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                  <span
                    className="tabular-nums"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      fontWeight: 500,
                      color: isCurrent ? 'var(--text-primary)' : styleTokens.text,
                      flexShrink: 0
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: isCurrent ? 'var(--accent-cyan)' : styleTokens.dot
                      }}
                    />
                    {node.label}
                  </span>

                  <code
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      color: node.codeSnippet ? 'var(--text-primary)' : 'var(--text-muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      minWidth: 0
                    }}
                  >
                    {node.codeSnippet ?? 'Source snippet unavailable'}
                  </code>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {node.category}
                  </span>
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: '11px',
                      color: node.executionCount > 0 ? 'var(--text-secondary)' : 'var(--text-muted)',
                      fontFamily: 'var(--font-mono)'
                    }}
                  >
                    {node.executionCount}x
                  </span>
                  {isCurrent ? (
                    <Play size={11} strokeWidth={1.75} color="var(--accent-cyan)" fill="var(--accent-cyan)" />
                  ) : isCompleted ? (
                    <CheckCircle2 size={11} strokeWidth={1.75} color="var(--accent-emerald)" />
                  ) : null}
                </div>
              </button>

              {outgoingEdges.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', paddingLeft: '12px' }}>
                  {outgoingEdges.map((edge) => {
                    const targetNode = nodeById.get(edge.toId);
                    if (!targetNode) return null;
                    const meta = EDGE_META[edge.type] || EDGE_META.sequence;
                    const targetStep = targetNode.stepIndices[0] ?? 0;

                    return (
                      <button
                        type="button"
                        key={edge.id}
                        onClick={() => onJumpToStep?.(targetStep)}
                        title={`Follow ${meta.label} edge to ${targetNode.label}`}
                        className="cf-btn"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          backgroundColor: edge.isCurrent ? 'rgba(56, 189, 248, 0.14)' : 'var(--bg-panel)',
                          border: `1px solid ${edge.isCurrent ? 'rgba(56, 189, 248, 0.4)' : 'var(--border-subtle)'}`,
                          color: edge.isCurrent ? '#7dd3fc' : meta.color,
                          fontSize: '10.5px',
                          fontFamily: 'var(--font-mono)',
                          cursor: 'pointer'
                        }}
                      >
                        <ArrowRight size={10} strokeWidth={1.75} />
                        <span>{targetNode.label}</span>
                        <span style={{ color: 'var(--text-muted)' }}>({meta.label})</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
