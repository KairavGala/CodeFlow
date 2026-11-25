/**
 * CodeFlow — Execution Playback Controls Bar
 * 
 * Provides interactive forward/backward stepping, auto-play timer control,
 * speed toggles, and live event telemetry descriptions.
 */

import React, { useEffect } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Play,
  Pause,
  Gauge
} from 'lucide-react';

export const PlaybackBar: React.FC = () => {
  const session = useWorkspaceStore((s) => s.session);
  const currentStep = useWorkspaceStore((s) => s.currentStep);
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const currentEvent = useWorkspaceStore((s) => s.currentEvent);
  const playbackStatus = useWorkspaceStore((s) => s.playbackStatus);
  const canStepForward = useWorkspaceStore((s) => s.canStepForward);
  const canStepBackward = useWorkspaceStore((s) => s.canStepBackward);
  const speedMs = useWorkspaceStore((s) => s.speedMs);
  const activeLine = useWorkspaceStore((s) => s.activeLine);

  const firstStep = useWorkspaceStore((s) => s.firstStep);
  const lastStep = useWorkspaceStore((s) => s.lastStep);
  const nextStep = useWorkspaceStore((s) => s.nextStep);
  const previousStep = useWorkspaceStore((s) => s.previousStep);
  const play = useWorkspaceStore((s) => s.play);
  const pause = useWorkspaceStore((s) => s.pause);
  const setSpeed = useWorkspaceStore((s) => s.setSpeed);

  const isPlaying = playbackStatus === 'playing';
  const hasSession = session !== null && totalSteps > 0;

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if typing in an input or textarea
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if (e.key === 'ArrowRight' && canStepForward) {
        e.preventDefault();
        nextStep();
      } else if (e.key === 'ArrowLeft' && canStepBackward) {
        e.preventDefault();
        previousStep();
      } else if (e.key === ' ' && hasSession) {
        e.preventDefault();
        if (isPlaying) pause();
        else play();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasSession, isPlaying, canStepForward, canStepBackward, nextStep, previousStep, play, pause]);

  return (
    <div
      style={{
        height: '42px',
        backgroundColor: '#0d131f',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        gap: '16px',
        userSelect: 'none'
      }}
    >
      {/* Left: Stepping and Play/Pause Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <button
          onClick={firstStep}
          disabled={!canStepBackward}
          title="Jump to Start (First Step)"
          className="btn-control"
          style={buttonStyle(!canStepBackward)}
        >
          <ChevronsLeft size={16} />
        </button>

        <button
          onClick={previousStep}
          disabled={!canStepBackward}
          title="Step Backward (Left Arrow)"
          className="btn-control"
          style={buttonStyle(!canStepBackward)}
        >
          <ChevronLeft size={18} />
        </button>

        <button
          onClick={isPlaying ? pause : play}
          disabled={!hasSession}
          title={isPlaying ? 'Pause (Space)' : 'Auto-Play (Space)'}
          style={{
            ...buttonStyle(!hasSession),
            backgroundColor: isPlaying ? '#0284c7' : '#1e293b',
            color: '#f8fafc',
            padding: '4px 10px',
            borderRadius: '5px'
          }}
        >
          {isPlaying ? <Pause size={14} fill="#ffffff" /> : <Play size={14} fill="#ffffff" />}
          <span style={{ fontSize: '11px', fontWeight: 600 }}>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        <button
          onClick={nextStep}
          disabled={!canStepForward}
          title="Step Forward (Right Arrow)"
          className="btn-control"
          style={buttonStyle(!canStepForward)}
        >
          <ChevronRight size={18} />
        </button>

        <button
          onClick={lastStep}
          disabled={!canStepForward}
          title="Jump to End (Last Step)"
          className="btn-control"
          style={buttonStyle(!canStepForward)}
        >
          <ChevronsRight size={16} />
        </button>

        {/* Step Counter */}
        <div
          style={{
            marginLeft: '8px',
            padding: '2px 8px',
            backgroundColor: '#131926',
            borderRadius: '4px',
            border: '1px solid var(--border-subtle)',
            fontSize: '11px',
            fontFamily: 'var(--font-mono)',
            color: '#94a3b8'
          }}
        >
          Step <span style={{ color: '#38bdf8', fontWeight: 600 }}>{hasSession ? currentStep + 1 : 0}</span> / {totalSteps}
        </div>
      </div>

      {/* Center: Live Execution Event Description */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          padding: '0 12px'
        }}
      >
        {currentEvent ? (
          <>
            <span
              className={`badge badge-${getEventBadgeColor(currentEvent.type)}`}
              style={{ textTransform: 'uppercase', fontSize: '9px' }}
            >
              {currentEvent.type.replace('_', ' ')}
            </span>
            <span
              style={{
                fontSize: '12px',
                color: '#e2e8f0',
                fontFamily: 'var(--font-mono)',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {currentEvent.description}
            </span>
          </>
        ) : (
          <span style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic' }}>
            Click &apos;Execute&apos; or press Run to start step-by-step visualisation.
          </span>
        )}
      </div>

      {/* Right: Speed Toggle & Current Line */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {activeLine && (
          <span
            style={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              color: '#38bdf8',
              backgroundColor: 'rgba(14, 165, 233, 0.1)',
              padding: '2px 6px',
              borderRadius: '4px',
              border: '1px solid rgba(14, 165, 233, 0.25)'
            }}
          >
            Line {activeLine}
          </span>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Gauge size={13} color="#94a3b8" />
          <select
            value={speedMs}
            onChange={(e) => setSpeed(Number(e.target.value))}
            style={{
              backgroundColor: '#131926',
              border: '1px solid var(--border-subtle)',
              borderRadius: '4px',
              padding: '2px 6px',
              color: '#94a3b8',
              fontSize: '11px',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value={1000}>0.5x (1000ms)</option>
            <option value={500}>1.0x (500ms)</option>
            <option value={250}>2.0x (250ms)</option>
            <option value={100}>4.0x (100ms)</option>
          </select>
        </div>
      </div>
    </div>
  );
};

function buttonStyle(disabled: boolean): React.CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    background: 'transparent',
    border: '1px solid transparent',
    color: disabled ? '#475569' : '#cbd5e1',
    cursor: disabled ? 'not-allowed' : 'pointer',
    padding: '4px 6px',
    borderRadius: '4px',
    transition: 'all 0.1s ease',
    opacity: disabled ? 0.4 : 1
  };
}

function getEventBadgeColor(type: string): string {
  switch (type) {
    case 'variable_declare':
    case 'variable_init':
    case 'variable_reassign':
      return 'cyan';
    case 'function_call':
    case 'function_return':
    case 'scope_enter':
    case 'scope_exit':
      return 'purple';
    case 'heap_allocate':
    case 'property_change':
    case 'element_change':
      return 'amber';
    case 'console_output':
      return 'emerald';
    case 'runtime_error':
      return 'rose';
    default:
      return 'cyan';
  }
}
