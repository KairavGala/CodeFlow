/**
 * CodeFlow — Unified Execution Map (M7)
 * 
 * Interactive SVG/HTML bird's-eye map of program statement progression.
 * Visualizes sequence paths, branch forks, loop back-edges, and current pointer.
 */

import React from 'react';
import { VisualExecutionMap } from '../../visualisation/types.js';
import { Compass, Play, CheckCircle2, AlertCircle } from 'lucide-react';

interface ExecutionMapProps {
  map: VisualExecutionMap;
  onJumpToStep?: (step: number) => void;
}

const CATEGORY_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  control: { bg: '#081726', border: '#0284c7', text: '#38bdf8' },
  variable: { bg: '#061a14', border: '#059669', text: '#34d399' },
  function: { bg: '#190c29', border: '#7c3aed', text: '#c084fc' },
  loop: { bg: '#241407', border: '#d97706', text: '#fbbf24' },
  output: { bg: '#0c1a24', border: '#0891b2', text: '#22d3ee' },
  error: { bg: '#290b10', border: '#dc2626', text: '#f87171' }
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
          color: '#64748b',
          fontSize: '12px',
          gap: '8px',
          padding: '24px'
        }}
      >
        <Compass size={28} color="#334155" />
        <div>Execution Map is waiting for execution.</div>
        <div style={{ fontSize: '11px', color: '#475569' }}>
          Click Run to trace the global statement graph and execution paths.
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
        padding: '12px',
        overflowY: 'auto'
      }}
    >
      {/* 1. Header with Legend */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '6px',
              backgroundColor: '#0c1a2e',
              border: '1px solid #0284c7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Compass size={13} color="#38bdf8" />
          </div>
          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#f1f5f9' }}>
              Unified Execution Map
            </div>
            <div style={{ fontSize: '10.5px', color: '#64748b' }}>
              {map.nodes.length} Statement Nodes · Interactive Bird's-Eye View
            </div>
          </div>
        </div>

        {/* Category Legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '10px' }}>
          <span style={{ color: '#38bdf8' }}>● Control</span>
          <span style={{ color: '#34d399' }}>● Variable</span>
          <span style={{ color: '#c084fc' }}>● Function</span>
          <span style={{ color: '#fbbf24' }}>● Loop</span>
        </div>
      </div>

      {/* 2. Interactive Statement Progression Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
          gap: '8px',
          backgroundColor: '#070b14',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          padding: '12px'
        }}
      >
        {map.nodes.map((node) => {
          const colors = CATEGORY_COLORS[node.category] || CATEGORY_COLORS.control;
          const isCurrent = node.isCurrent;
          const isCompleted = node.state === 'completed';
          const firstStep = node.stepIndices[0] ?? 0;

          return (
            <button
              key={node.id}
              onClick={() => onJumpToStep?.(firstStep)}
              title={`Line ${node.line} (Executed ${node.executionCount} times). Click to jump.`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: isCurrent ? '#0c2238' : colors.bg,
                border: `1px solid ${isCurrent ? '#38bdf8' : isCompleted ? colors.border : '#1e293b'}`,
                boxShadow: isCurrent ? '0 0 10px rgba(56, 189, 248, 0.25)' : 'none',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'monospace', fontSize: '11px', fontWeight: 700, color: colors.text }}>
                  {node.label}
                </span>

                {isCurrent ? (
                  <Play size={10} color="#38bdf8" fill="#38bdf8" />
                ) : isCompleted ? (
                  <CheckCircle2 size={10} color="#10b981" />
                ) : null}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '9.5px' }}>
                <span style={{ color: '#64748b', textTransform: 'capitalize' }}>
                  {node.category}
                </span>
                <span
                  style={{
                    color: node.executionCount > 0 ? '#94a3b8' : '#475569',
                    fontFamily: 'monospace'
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
