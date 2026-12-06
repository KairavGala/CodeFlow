/**
 * CodeFlow — Interactive Execution Timeline Scrubber Component
 *
 * Renders a visual scrubber across all recorded execution steps,
 * categorizing event types and supporting random-access clicking.
 */

import React, { useRef } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { formatTelemetryText } from '../../utils/formatTelemetry.js';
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
          <Activity size={14} strokeWidth={1.5} color="var(--accent-cyan)" />
          <span style={{ color: 'var(--text-primary)' }}>Execution timeline</span>
        </div>
        <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          {hasSteps ? `${currentStep + 1} / ${totalSteps} (${Math.round(progressPercent)}%)` : '0 / 0'}
        </span>
      </div>

      <div
        style={{
          flex: 1,
          padding: '12px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: '10px',
          backgroundColor: 'var(--bg-canvas)'
        }}
      >
        {!hasSteps ? (
          <div
            style={{
              color: 'var(--text-muted)',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Clock size={14} strokeWidth={1.5} />
            <span>Timeline activates once program execution begins</span>
          </div>
        ) : (
          <>
            {/* Interactive Timeline Track */}
            <div
              ref={trackRef}
              onClick={handleTrackClick}
              style={{
                position: 'relative',
                height: '20px',
                backgroundColor: 'var(--bg-panel)',
                borderRadius: '6px',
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
                  backgroundColor: 'rgba(56, 189, 248, 0.16)',
                  borderRight: '2px solid var(--accent-cyan)',
                  transition: 'width 60ms var(--ease-out)'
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
                        width: isCurrent ? '3px' : '2px',
                        height: isCurrent ? '100%' : '60%',
                        backgroundColor: isCurrent ? '#ededed' : getEventColor(evt.type),
                        transform: 'translateX(-50%)',
                        zIndex: isCurrent ? 5 : 2,
                        borderRadius: '1px'
                      }}
                      title={`Step ${idx + 1}: ${formatTelemetryText(evt.description)}`}
                    />
                  );
                })
              ) : (
                <div
                  style={{
                    position: 'absolute',
                    left: `${progressPercent}%`,
                    width: '3px',
                    height: '100%',
                    backgroundColor: '#ededed',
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
                gap: '8px',
                fontSize: '11px',
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {[
                  { label: 'Variables', color: '#38bdf8' },
                  { label: 'Functions', color: '#a78bfa' },
                  { label: 'Heap', color: '#e5a93b' },
                  { label: 'Console', color: '#4cc38a' }
                ].map((item) => (
                  <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: item.color }} />
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>

              <span className="tabular-nums" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                Step {currentStep + 1} of {totalSteps}
              </span>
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
      return '#a78bfa';
    case 'heap_allocate':
    case 'property_change':
    case 'element_change':
      return '#e5a93b';
    case 'console_output':
      return '#4cc38a';
    case 'runtime_error':
      return '#e5484d';
    default:
      return '#85858b';
  }
}
