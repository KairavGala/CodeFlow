/**
 * CodeFlow — Execution Playback Controls Bar
 *
 * Provides interactive forward/backward stepping, auto-play timer control,
 * speed toggles, and live event telemetry descriptions.
 */

import React, { useEffect } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { useOnboardingStore } from '../../store/onboardingStore.js';
import { formatTelemetryText } from '../../utils/formatTelemetry.js';
import { getSemanticTokenForEventType } from '../../styles/semanticTokens.js';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Play,
  Pause,
  Gauge
} from 'lucide-react';

/**
 * Guards global playback shortcuts (F5) so typing in inputs, interacting with
 * focused buttons/selects/sliders, or operating inside modals never triggers
 * background timeline stepping.
 */
export function shouldHandleGlobalPlaybackShortcut(
  e: Pick<KeyboardEvent, 'target' | 'altKey' | 'ctrlKey' | 'metaKey'>,
  hasOpenModal: boolean
): boolean {
  if (hasOpenModal) return false;
  if (e.altKey || e.ctrlKey || e.metaKey) return false;

  const target = e.target as HTMLElement | null;
  if (!target) return true;

  const tagName = target.tagName?.toUpperCase();
  if (
    tagName &&
    ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(tagName)
  ) {
    return false;
  }

  if (target.isContentEditable) return false;
  if (typeof target.closest === 'function') {
    if (target.closest('[role="dialog"], [role="slider"], .monaco-editor')) {
      return false;
    }
  }

  return true;
}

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
  const isOnboardingOpen = useOnboardingStore((s) => s.isOnboardingOpen);
  const isShortcutsOpen = useOnboardingStore((s) => s.isShortcutsOpen);
  const hasOpenModal = isOnboardingOpen || isShortcutsOpen;

  // Keyboard navigation shortcuts (F5, F6)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!shouldHandleGlobalPlaybackShortcut(e, hasOpenModal)) {
        return;
      }

      if (e.key === 'ArrowRight' && canStepForward) {
        e.preventDefault();
        nextStep();
      } else if (e.key === 'ArrowLeft' && canStepBackward) {
        e.preventDefault();
        previousStep();
      } else if (e.key === 'Home' && canStepBackward) {
        e.preventDefault();
        firstStep();
      } else if (e.key === 'End' && canStepForward) {
        e.preventDefault();
        lastStep();
      } else if (e.key === ' ' && hasSession) {
        e.preventDefault();
        if (isPlaying) pause();
        else play();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    hasOpenModal,
    hasSession,
    isPlaying,
    canStepForward,
    canStepBackward,
    firstStep,
    lastStep,
    nextStep,
    previousStep,
    play,
    pause
  ]);

  return (
    <div
      className="playback-bar"
      style={{
        minHeight: '40px',
        backgroundColor: 'var(--bg-subtle)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '4px 16px',
        gap: '12px',
        userSelect: 'none',
        flexWrap: 'wrap'
      }}
    >
      {/* Left: Stepping and Play/Pause Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
        <button
          type="button"
          onClick={firstStep}
          disabled={!canStepBackward}
          title="Jump to start (Home)"
          aria-label="Jump to start"
          className="cf-btn"
          style={buttonStyle(!canStepBackward)}
        >
          <ChevronsLeft size={16} strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={previousStep}
          disabled={!canStepBackward}
          title="Step backward (Left Arrow)"
          aria-label="Step backward"
          className="cf-btn"
          style={buttonStyle(!canStepBackward)}
        >
          <ChevronLeft size={16} strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={isPlaying ? pause : play}
          disabled={!hasSession}
          title={isPlaying ? 'Pause (Space)' : 'Auto-play (Space)'}
          className="cf-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            height: '28px',
            backgroundColor: isPlaying ? 'var(--accent-cyan-solid)' : 'var(--bg-surface-active)',
            border: '1px solid var(--border-subtle)',
            color: isPlaying ? '#ffffff' : 'var(--text-primary)',
            padding: '0 10px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 500,
            cursor: !hasSession ? 'not-allowed' : 'pointer',
            opacity: !hasSession ? 0.45 : 1
          }}
        >
          {isPlaying ? (
            <Pause size={13} strokeWidth={1.75} fill="currentColor" />
          ) : (
            <Play size={13} strokeWidth={1.75} fill="currentColor" />
          )}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        <button
          type="button"
          onClick={nextStep}
          disabled={!canStepForward}
          title="Step forward (Right Arrow)"
          aria-label="Step forward"
          className="cf-btn"
          style={buttonStyle(!canStepForward)}
        >
          <ChevronRight size={16} strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={lastStep}
          disabled={!canStepForward}
          title="Jump to end (End)"
          aria-label="Jump to end"
          className="cf-btn"
          style={buttonStyle(!canStepForward)}
        >
          <ChevronsRight size={16} strokeWidth={1.5} />
        </button>

        {/* Step Counter */}
        <div
          className="tabular-nums"
          style={{
            marginLeft: '8px',
            padding: '3px 8px',
            backgroundColor: 'var(--bg-panel)',
            borderRadius: '6px',
            border: '1px solid var(--border-subtle)',
            fontSize: '12px',
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-secondary)',
            whiteSpace: 'nowrap'
          }}
        >
          Step{' '}
          <span style={{ color: hasSession ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: 500 }}>
            {hasSession ? currentStep + 1 : 0}
          </span>{' '}
          / {totalSteps}
        </div>
      </div>

      {/* Center: Live Execution Event Description */}
      <div
        className="playback-event-desc"
        style={{
          flex: '1 1 200px',
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          overflow: 'hidden'
        }}
      >
        {currentEvent ? (
          <>
            <span className={getEventBadgeClass(currentEvent.type)} style={{ flexShrink: 0 }}>
              {formatEventTypeLabel(currentEvent.type)}
            </span>
            <span
              title={formatTelemetryText(currentEvent.description)}
              style={{
                fontSize: '12px',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {formatTelemetryText(currentEvent.description)}
            </span>
          </>
        ) : (
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Run code to trace execution step by step
          </span>
        )}
      </div>

      {/* Right: Signature Line Coordinate & Speed Toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        {hasSession && activeLine && (
          <span className="coord-chip hide-on-mobile" title={`Active line ${activeLine}`}>
            <span style={{ color: 'var(--accent-cyan)' }}>L{activeLine}</span>
          </span>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Gauge size={14} strokeWidth={1.5} color="var(--text-muted)" aria-hidden="true" />
          <select
            aria-label="Playback speed"
            className="cf-select"
            value={speedMs}
            onChange={(e) => setSpeed(Number(e.target.value))}
            style={{
              backgroundColor: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              height: '28px',
              padding: '0 24px 0 8px',
              color: 'var(--text-secondary)',
              fontSize: '12px',
              fontFamily: 'var(--font-mono)',
              cursor: 'pointer'
            }}
          >
            <option value={1000}>0.5x</option>
            <option value={500}>1.0x</option>
            <option value={250}>2.0x</option>
            <option value={100}>4.0x</option>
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
    width: '28px',
    height: '28px',
    background: 'transparent',
    border: '1px solid transparent',
    color: disabled ? 'var(--text-muted)' : 'var(--text-secondary)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    borderRadius: '6px',
    opacity: disabled ? 0.4 : 1
  };
}

function formatEventTypeLabel(type: string): string {
  const spaced = type.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function getEventBadgeClass(type: string): string {
  return getSemanticTokenForEventType(type)?.badgeClass ?? 'badge badge-neutral';
}
