/**
 * CodeFlow — Interactive Execution Timeline Scrubber Component
 *
 * Renders a visual scrubber across all recorded execution steps,
 * categorizing event types and supporting random-access clicking.
 */

import React, { useRef } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { formatTelemetryText } from '../../utils/formatTelemetry.js';
import { getEventSemanticDotColor, SEMANTIC_TOKENS } from '../../styles/semanticTokens.js';
import { Activity, Clock } from 'lucide-react';

/**
 * Maps a 0-based step index onto a 0..100% horizontal timeline coordinate (F22),
 * ensuring the progress fill aligns identically with the active event marker.
 */
export function calculateTimelinePositionPercent(stepIndex: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0;
  if (totalSteps === 1) return 100;
  const clamped = Math.max(0, Math.min(totalSteps - 1, stepIndex));
  return (clamped / (totalSteps - 1)) * 100;
}

export interface TimelineProps {
  sessionOverride?: ReturnType<typeof useWorkspaceStore.getState>['session'];
  currentStepOverride?: number;
  totalStepsOverride?: number;
}

export const Timeline: React.FC<TimelineProps> = ({
  sessionOverride,
  currentStepOverride,
  totalStepsOverride
}) => {
  const storeSession = useWorkspaceStore((s) => s.session);
  const storeCurrentStep = useWorkspaceStore((s) => s.currentStep);
  const storeTotalSteps = useWorkspaceStore((s) => s.totalSteps);
  const jumpToStep = useWorkspaceStore((s) => s.jumpToStep);

  const session = sessionOverride !== undefined ? sessionOverride : storeSession;
  const currentStep = currentStepOverride !== undefined ? currentStepOverride : storeCurrentStep;
  const totalSteps = totalStepsOverride !== undefined ? totalStepsOverride : storeTotalSteps;

  const trackRef = useRef<HTMLDivElement>(null);

  const timeline = session?.timeline || [];
  const hasSteps = totalSteps > 0;
  const activePct = calculateTimelinePositionPercent(currentStep, totalSteps);

  const scrubToClientX = (clientX: number) => {
    if (!trackRef.current || !hasSteps) return;
    const rect = trackRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const clickX = clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const targetStep =
      totalSteps > 1 ? Math.round(ratio * (totalSteps - 1)) : 0;
    jumpToStep(Math.max(0, Math.min(totalSteps - 1, targetStep)));
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasSteps) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    scrubToClientX(e.clientX);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasSteps || (e.buttons & 1) === 0) return;
    scrubToClientX(e.clientX);
  };

  const handleTrackKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasSteps) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      jumpToStep(Math.min(totalSteps - 1, currentStep + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      jumpToStep(Math.max(0, currentStep - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      jumpToStep(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      jumpToStep(totalSteps - 1);
    }
  };

  return (
    <div className="panel-container" style={{ flex: 1, height: '100%' }}>
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={14} strokeWidth={1.5} color="var(--accent-cyan)" />
          <span style={{ color: 'var(--text-primary)' }}>Execution timeline</span>
        </div>
        <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          {hasSteps ? `${currentStep + 1} / ${totalSteps}` : '0 / 0'}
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
            {/* Interactive Accessible Timeline Slider Track (F13, F22) */}
            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Execution timeline scrubber"
              aria-valuemin={1}
              aria-valuemax={Math.max(1, totalSteps)}
              aria-valuenow={currentStep + 1}
              aria-valuetext={`Step ${currentStep + 1} of ${totalSteps}`}
              onPointerDown={handleTrackPointerDown}
              onPointerMove={handleTrackPointerMove}
              onKeyDown={handleTrackKeyDown}
              style={{
                position: 'relative',
                height: '20px',
                backgroundColor: 'var(--bg-panel)',
                borderRadius: '6px',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                touchAction: 'none'
              }}
              title="Click, drag, or use arrow keys to scrub execution steps"
            >
              {/* Single Aligned Progress Fill */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  bottom: 0,
                  width: `${activePct}%`,
                  backgroundColor: 'rgba(56, 189, 248, 0.16)',
                  transition: 'width 60ms var(--ease-out)'
                }}
              />

              {/* Event Step Markers */}
              {timeline.length <= 150 ? (
                timeline.map((evt, idx) => {
                  const leftPct = calculateTimelinePositionPercent(idx, totalSteps);
                  const isCurrent = idx === currentStep;

                  return (
                    <div
                      key={evt.id || idx}
                      style={{
                        position: 'absolute',
                        left: `${leftPct}%`,
                        width: isCurrent ? '3px' : '2px',
                        height: isCurrent ? '100%' : '60%',
                        backgroundColor: isCurrent ? '#ededed' : getEventSemanticDotColor(evt.type),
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
                    left: `${activePct}%`,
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
                  { label: 'Variables', color: SEMANTIC_TOKENS.variable.dot },
                  { label: 'Functions', color: SEMANTIC_TOKENS.function.dot },
                  { label: 'Heap', color: SEMANTIC_TOKENS.heap.dot },
                  { label: 'Console', color: SEMANTIC_TOKENS.console.dot }
                ].map((item) => (
                  <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: item.color }} />
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
