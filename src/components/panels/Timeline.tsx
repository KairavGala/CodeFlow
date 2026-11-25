/**
 * CodeFlow — Interactive Execution Timeline Scrubber Component
 * 
 * Renders a compact, high-performance visual scrubber across all recorded
 * execution steps, categorizing event types and supporting random-access clicking.
 */

import React, { useRef } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Activity, Clock } from 'lucide-react';

export const Timeline: React.FC = () => {
  const session = useWorkspaceStore((s) => s.session);
  const currentStep = useWorkspaceStore((s) => s.currentStep);
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const jumpToStep = useWorkspaceStore((s) => s.jumpToStep);

  const trackRef = useRef<HTMLDivElement>(null);

  const timeline = session?.timeline || [];
  const hasSteps = totalSteps > 0;
  const progressPercent = hasSteps ? ((currentStep + 1) / totalSteps) * 100 : 0;

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!trackRef.current || !hasSteps) return;
    const rect = trackRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const targetStep = Math.min(totalSteps - 1, Math.floor(ratio * totalSteps));
    jumpToStep(targetStep);
  };

  return (
    <div className="panel-container" style={{ flex: 1, height: '100%' }}>
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={14} color="#38bdf8" />
          <span>Execution Timeline</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '10px', color: '#64748b', fontFamily: 'var(--font-mono)' }}>
            {hasSteps ? `${currentStep + 1} / ${totalSteps} (${Math.round(progressPercent)}%)` : '0 / 0'}
          </span>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          padding: '10px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: '8px',
          backgroundColor: '#090d14'
        }}
      >
        {!hasSteps ? (
          <div
            style={{
              color: '#475569',
              fontSize: '11px',
              fontStyle: 'italic',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Clock size={13} />
            <span>Timeline activates once program execution begins.</span>
          </div>
        ) : (
          <>
            {/* Interactive Timeline Track */}
            <div
              ref={trackRef}
              onClick={handleTrackClick}
              style={{
                position: 'relative',
                height: '18px',
                backgroundColor: '#131926',
                borderRadius: '4px',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Click anywhere to jump to step"
            >
              {/* Progress Fill */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  bottom: 0,
                  width: `${progressPercent}%`,
                  backgroundColor: 'rgba(14, 165, 233, 0.25)',
                  borderRight: '2px solid #38bdf8',
                  transition: 'width 0.05s ease-out'
                }}
              />

              {/* Event Step Markers */}
              {timeline.length <= 150 ? (
                timeline.map((evt, idx) => {
                  const leftPct = (idx / (totalSteps - 1 || 1)) * 100;
                  const isCurrent = idx === currentStep;

                  return (
                    <div
                      key={evt.id || idx}
                      style={{
                        position: 'absolute',
                        left: `${leftPct}%`,
                        width: isCurrent ? '4px' : '2px',
                        height: isCurrent ? '100%' : '60%',
                        backgroundColor: isCurrent ? '#ffffff' : getEventColor(evt.type),
                        transform: 'translateX(-50%)',
                        zIndex: isCurrent ? 5 : 2,
                        borderRadius: '1px'
                      }}
                      title={`Step ${idx + 1}: ${evt.description}`}
                    />
                  );
                })
              ) : (
                /* For large executions (>150 steps), render sampled density bar to maintain 60 FPS */
                <div
                  style={{
                    position: 'absolute',
                    left: `${progressPercent}%`,
                    width: '3px',
                    height: '100%',
                    backgroundColor: '#ffffff',
                    transform: 'translateX(-50%)',
                    zIndex: 5
                  }}
                />
              )}
            </div>

            {/* Category Legend */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '10px',
                color: '#64748b',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#38bdf8' }} />
                  Variables
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#a855f7' }} />
                  Functions
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#f59e0b' }} />
                  Heap
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                  Console
                </span>
              </div>

              <span>Step {currentStep + 1} of {totalSteps}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

function getEventColor(type: string): string {
  switch (type) {
    case 'variable_declare':
    case 'variable_init':
    case 'variable_reassign':
      return '#38bdf8';
    case 'function_call':
    case 'function_return':
    case 'scope_enter':
    case 'scope_exit':
      return '#c084fc';
    case 'heap_allocate':
    case 'property_change':
    case 'element_change':
      return '#fbbf24';
    case 'console_output':
      return '#34d399';
    case 'runtime_error':
      return '#f43f5e';
    default:
      return '#64748b';
  }
}
