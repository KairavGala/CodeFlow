/**
 * CodeFlow — Loop & Iteration Visualiser (M7)
 * 
 * Visualizes loop execution: initialization, iteration counter,
 * condition evaluation, body repetition, variable update, and termination.
 */

import React from 'react';
import { VisualLoop } from '../../visualisation/types.js';
import { Repeat, ArrowRight, Play, CheckCircle2, RotateCw } from 'lucide-react';

interface LoopVisualiserProps {
  loop: VisualLoop | null;
  onJumpToStep?: (step: number) => void;
}

export const LoopVisualiser: React.FC<LoopVisualiserProps> = ({ loop, onJumpToStep }) => {
  if (!loop) {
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
        <Repeat size={28} color="#334155" />
        <div>No loop iterations currently active.</div>
        <div style={{ fontSize: '11px', color: '#475569' }}>
          Execute a <code>for</code> or <code>while</code> loop to observe iterations step-by-step.
        </div>
      </div>
    );
  }

  const STAGES = [
    { key: 'init', label: '1. Init' },
    { key: 'condition', label: '2. Condition' },
    { key: 'body', label: '3. Body Execute' },
    { key: 'update', label: '4. Update' }
  ];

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
      {/* 1. Header with Iteration Badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '6px',
              backgroundColor: '#1f1638',
              border: '1px solid #7c3aed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Repeat size={13} color="#a78bfa" />
          </div>
          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#f1f5f9' }}>
              Loop Execution Engine ({loop.loopType.toUpperCase()})
            </div>
            <div style={{ fontSize: '10.5px', color: '#64748b' }}>
              Line {loop.line} · {loop.totalIterationsSoFar} Iterations Completed
            </div>
          </div>
        </div>

        <div
          style={{
            fontSize: '11px',
            fontWeight: 700,
            padding: '3px 10px',
            borderRadius: '999px',
            backgroundColor: loop.isTerminated ? '#37141a' : '#1e1b4b',
            color: loop.isTerminated ? '#f87171' : '#c084fc',
            border: `1px solid ${loop.isTerminated ? '#7f1d1d' : '#6366f1'}`
          }}
        >
          {loop.isTerminated ? 'TERMINATED' : `ITERATION #${loop.currentIteration}`}
        </div>
      </div>

      {/* 2. Visual Loop Cycle Pipeline */}
      <div
        style={{
          backgroundColor: '#070b14',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        <div style={{ fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Current Loop Stage
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {STAGES.map((s, idx) => {
            const isCurrentStage = loop.stage === s.key;
            return (
              <React.Fragment key={s.key}>
                <div
                  style={{
                    flex: 1,
                    padding: '8px 4px',
                    borderRadius: '6px',
                    textAlign: 'center',
                    fontSize: '11px',
                    fontWeight: isCurrentStage ? 700 : 500,
                    backgroundColor: isCurrentStage ? '#2e1065' : '#0d1322',
                    border: `1px solid ${isCurrentStage ? '#8b5cf6' : '#1e293b'}`,
                    color: isCurrentStage ? '#e9d5ff' : '#64748b',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {s.label}
                </div>
                {idx < STAGES.length - 1 && (
                  <ArrowRight size={11} color="#334155" style={{ flexShrink: 0 }} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 3. Variables & Condition Monitor */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        {/* Index Variable Card */}
        <div
          style={{
            backgroundColor: '#090d16',
            border: '1px solid #1e293b',
            borderRadius: '8px',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>Loop Variable</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontFamily: 'monospace', fontSize: '13px', color: '#38bdf8', fontWeight: 600 }}>
              {loop.indexVariable?.name || 'i'}
            </span>
            <span style={{ color: '#64748b' }}>=</span>
            <span
              style={{
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#34d399',
                backgroundColor: '#064e3b',
                padding: '1px 6px',
                borderRadius: '4px',
                fontWeight: 700
              }}
            >
              {loop.indexVariable?.value !== undefined ? String(loop.indexVariable.value) : '0'}
            </span>
          </div>
        </div>

        {/* Condition Card */}
        <div
          style={{
            backgroundColor: '#090d16',
            border: '1px solid #1e293b',
            borderRadius: '8px',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>Condition Evaluation</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#f1f5f9' }}>
              {loop.conditionText || 'condition'}
            </span>
            <ArrowRight size={11} color="#64748b" />
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: loop.conditionResult ? '#10b981' : '#f87171'
              }}
            >
              {String(loop.conditionResult ?? true)}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Iteration History Timeline */}
      {loop.iterationHistory.length > 0 && (
        <div>
          <div
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: '#94a3b8',
              marginBottom: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RotateCw size={12} />
            <span>Recorded Iterations</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {loop.iterationHistory.map((iter) => (
              <button
                key={`iter-${iter.iteration}`}
                onClick={() => onJumpToStep?.(iter.stepIndex)}
                title={`Jump to Iteration #${iter.iteration} (Step ${iter.stepIndex + 1})`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 8px',
                  backgroundColor: iter.iteration === loop.currentIteration ? '#311042' : '#0c1322',
                  border: `1px solid ${iter.iteration === loop.currentIteration ? '#a855f7' : '#1e293b'}`,
                  borderRadius: '5px',
                  color: iter.iteration === loop.currentIteration ? '#f3e8ff' : '#94a3b8',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                <Play size={9} fill={iter.iteration === loop.currentIteration ? '#c084fc' : '#64748b'} />
                <span>Iter #{iter.iteration}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
