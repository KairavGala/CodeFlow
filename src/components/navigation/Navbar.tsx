/**
 * CodeFlow — Top Navigation Bar Component
 *
 * Houses brand identity, example program selector, execution status indicator,
 * workspace view switches, and primary execution controls.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { useAiStore } from '../../store/aiStore.js';
import { useOnboardingStore } from '../../store/onboardingStore.js';
import { EXAMPLE_PROGRAMS } from '../../examples/examplePrograms.js';
import {
  Play,
  RotateCcw,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  MessageSquareCode,
  Activity,
  Keyboard,
  HelpCircle,
  Code2,
  SearchCode,
  Terminal,
  Edit3
} from 'lucide-react';

export interface NavbarProps {
  isTraceStaleOverride?: boolean;
  activeExampleIdOverride?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  isTraceStaleOverride,
  activeExampleIdOverride
}) => {
  const isExecuting = useWorkspaceStore((s) => s.isExecuting);
  const status = useWorkspaceStore((s) => s.status);
  const storeIsTraceStale = useWorkspaceStore((s) => s.isTraceStale);
  const storeActiveExampleId = useWorkspaceStore((s) => s.activeExampleId);
  const isTraceStale =
    isTraceStaleOverride !== undefined ? isTraceStaleOverride : storeIsTraceStale;
  const activeExampleId =
    activeExampleIdOverride !== undefined ? activeExampleIdOverride : storeActiveExampleId;
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const error = useWorkspaceStore((s) => s.error);
  const runExecution = useWorkspaceStore((s) => s.runExecution);
  const resetExecution = useWorkspaceStore((s) => s.resetExecution);
  const loadExample = useWorkspaceStore((s) => s.loadExample);
  const workspaceView = useWorkspaceStore((s) => s.workspaceView);
  const setWorkspaceView = useWorkspaceStore((s) => s.setWorkspaceView);
  const isAiOpen = useAiStore((s) => s.isOpen);
  const toggleAiPanel = useAiStore((s) => s.togglePanel);
  const openOnboarding = useOnboardingStore((s) => s.openOnboarding);
  const openShortcuts = useOnboardingStore((s) => s.openShortcuts);

  const logCount = currentSnapshot?.consoleOutput?.length || 0;

  const isVisualiseActive =
    workspaceView === 'visualise' || workspaceView === 'studio' || workspaceView === 'focus';
  const isInspectActive = workspaceView === 'inspect' || workspaceView === 'classic';

  return (
    <header
      data-testid="navbar"
      className="cf-navbar"
      style={{
        minHeight: '48px',
        backgroundColor: 'var(--bg-deepest)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 16px',
        userSelect: 'none',
        gap: '10px',
        flexWrap: 'wrap'
      }}
    >
      {/* Left: Flat Brand Mark & Example Selector */}
      <div className="navbar-left" style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flexShrink: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <div
            aria-hidden="true"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-surface-active)',
              border: '1px solid var(--border-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {/* Flat Execution Trace Mark */}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 12h4l2.5-6 3 12 2.5-6H20"
                stroke="#ededed"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="20" cy="12" r="2" fill="#38bdf8" />
            </svg>
          </div>
          <span
            className="navbar-brand-text"
            style={{
              fontWeight: 600,
              fontSize: '15px',
              letterSpacing: '0',
              color: 'var(--text-primary)'
            }}
          >
            CodeFlow
          </span>
        </div>

        {/* Example Program Selector (F8, F10) */}
        <div
          className="navbar-example-picker"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexShrink: 1 }}
        >
          <span
            className="navbar-examples-label"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              color: 'var(--text-muted)',
              fontWeight: 400,
              whiteSpace: 'nowrap'
            }}
          >
            <BookOpen size={14} strokeWidth={1.5} color="currentColor" aria-hidden="true" />
            <span>Examples</span>
          </span>
          <select
            aria-label="Example programs"
            className="cf-select navbar-examples-select"
            value={activeExampleId}
            onChange={(e) => {
              const selected = EXAMPLE_PROGRAMS.find((p) => p.id === e.target.value);
              if (selected) loadExample(selected.code, selected.id);
            }}
            style={{
              backgroundColor: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '0 26px 0 8px',
              color: 'var(--text-primary)',
              fontSize: '12px',
              width: 'min(220px, 34vw)',
              minWidth: '120px',
              maxWidth: '220px',
              height: '32px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontFamily: 'inherit',
              cursor: 'pointer'
            }}
          >
            {EXAMPLE_PROGRAMS.map((prog) => (
              <option key={prog.id} value={prog.id}>
                {prog.title}
              </option>
            ))}
            <option value="custom" disabled>
              Custom code
            </option>
          </select>
        </div>
      </div>

      {/* Center: Workspace Mode Tabs */}
      <nav
        role="tablist"
        aria-label="Workspace views"
        className="navbar-tabs"
        style={{
          display: 'flex',
          alignItems: 'center',
          backgroundColor: 'var(--bg-canvas)',
          padding: '3px',
          borderRadius: '8px',
          border: '1px solid var(--border-subtle)',
          gap: '2px',
          flexShrink: 0
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={workspaceView === 'code'}
          aria-label="Code view"
          onClick={() => setWorkspaceView('code')}
          title="Code view: Editor & studio split (Alt+1)"
          className="cf-btn"
          style={navTabStyle(workspaceView === 'code')}
        >
          <Code2 size={14} strokeWidth={1.5} aria-hidden="true" />
          <span className="navbar-mode-text">Code</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={isVisualiseActive}
          aria-label="Visualise view"
          onClick={() => setWorkspaceView('visualise')}
          title="Visualise view: Full-width Execution Studio (Alt+2)"
          className="cf-btn"
          style={navTabStyle(isVisualiseActive)}
        >
          <Activity size={14} strokeWidth={1.5} aria-hidden="true" />
          <span className="navbar-mode-text">Visualise</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={isInspectActive}
          aria-label="Inspect view"
          onClick={() => setWorkspaceView('inspect')}
          title="Inspect view: Scopes, Call Stack & Heap (Alt+3)"
          className="cf-btn"
          style={navTabStyle(isInspectActive)}
        >
          <SearchCode size={14} strokeWidth={1.5} aria-hidden="true" />
          <span className="navbar-mode-text">Inspect</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceView === 'console'}
          aria-label="Console view"
          onClick={() => setWorkspaceView('console')}
          title="Console view: Output terminal (Alt+4)"
          className="cf-btn"
          style={navTabStyle(workspaceView === 'console')}
        >
          <Terminal size={14} strokeWidth={1.5} aria-hidden="true" />
          <span className="navbar-mode-text">Console</span>
          {logCount > 0 && (
            <span
              className="tabular-nums"
              style={{
                fontSize: '11px',
                fontFamily: 'var(--font-mono)',
                color: workspaceView === 'console' ? 'var(--accent-emerald)' : 'var(--text-muted)',
                paddingLeft: '2px'
              }}
            >
              {logCount}
            </span>
          )}
        </button>
      </nav>

      {/* Right: Execution Status & Actions */}
      <div className="navbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, flexWrap: 'wrap', maxWidth: '100%' }}>
        {/* Status Indicator (F14) */}
        {isExecuting && (
          <div className="badge badge-cyan navbar-status-badge" style={{ gap: '6px' }}>
            <Loader2 size={12} strokeWidth={1.75} className="animate-spin" />
            <span>Running</span>
          </div>
        )}

        {!isExecuting && isTraceStale && (
          <div
            data-testid="navbar-modified-badge"
            className="badge badge-amber navbar-stale-badge"
            title="Code has changed since the last execution. Click Execute to refresh the trace."
            style={{ gap: '5px', whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            <Edit3 size={12} strokeWidth={1.75} aria-hidden="true" />
            <span>Modified</span>
          </div>
        )}

        {!isExecuting && !isTraceStale && status === 'ready' && (
          <div
            className="badge badge-emerald navbar-status-badge hide-on-tablet"
            style={{ gap: '6px' }}
          >
            <CheckCircle2 size={12} strokeWidth={1.75} />
            <span>{totalSteps} steps</span>
          </div>
        )}

        {!isExecuting && !isTraceStale && status === 'error' && (
          <div
            className="badge badge-rose navbar-status-badge hide-on-tablet"
            style={{ gap: '6px' }}
          >
            <AlertTriangle size={12} strokeWidth={1.75} />
            <span>{error?.name || 'Error'}</span>
          </div>
        )}

        {!isExecuting && status === 'idle' && (
          <span
            className="navbar-status-badge hide-on-tablet"
            style={{
              fontSize: '12px',
              color: 'var(--text-muted)',
              fontWeight: 400,
              whiteSpace: 'nowrap'
            }}
          >
            Idle
          </span>
        )}

        {/* Primary Execute Button */}
        <button
          type="button"
          onClick={() => runExecution()}
          disabled={isExecuting}
          aria-label={isExecuting ? 'Executing code' : 'Execute code'}
          title="Execute code (Ctrl+Enter)"
          className="cf-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            height: '32px',
            backgroundColor: 'var(--text-primary)',
            color: 'var(--bg-canvas)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '8px',
            padding: '0 12px',
            fontWeight: 500,
            fontSize: '12px',
            cursor: isExecuting ? 'not-allowed' : 'pointer',
            opacity: isExecuting ? 0.65 : 1,
            whiteSpace: 'nowrap'
          }}
          onMouseEnter={(e) => {
            if (!isExecuting) e.currentTarget.style.backgroundColor = '#ffffff';
          }}
          onMouseLeave={(e) => {
            if (!isExecuting) e.currentTarget.style.backgroundColor = 'var(--text-primary)';
          }}
        >
          <Play size={13} strokeWidth={2} fill="currentColor" />
          <span className="navbar-btn-text">Execute</span>
        </button>

        {/* Secondary Reset Button */}
        <button
          type="button"
          onClick={() => resetExecution()}
          aria-label="Reset workspace"
          title="Reset workspace (Ctrl+Shift+R)"
          className="cf-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            height: '32px',
            backgroundColor: 'transparent',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            padding: '0 10px',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
            e.currentTarget.style.borderColor = 'var(--border-muted)';
            e.currentTarget.style.color = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
        >
          <RotateCcw size={13} strokeWidth={1.5} />
          <span className="navbar-btn-text">Reset</span>
        </button>

        {/* Secondary AI Tutor Toggle */}
        <button
          type="button"
          onClick={() => toggleAiPanel()}
          aria-label={isAiOpen ? 'Hide AI Tutor' : 'Show AI Tutor'}
          aria-pressed={isAiOpen}
          aria-expanded={isAiOpen}
          aria-controls="ai-tutor-drawer"
          title={isAiOpen ? 'Hide AI Tutor (Ctrl+I)' : 'Show AI Tutor (Ctrl+I)'}
          className="cf-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            height: '32px',
            backgroundColor: isAiOpen ? 'var(--bg-surface-active)' : 'transparent',
            color: isAiOpen ? 'var(--text-primary)' : 'var(--text-secondary)',
            border: `1px solid ${isAiOpen ? 'var(--accent-cyan)' : 'var(--border-subtle)'}`,
            borderRadius: '8px',
            padding: '0 10px',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            boxShadow: isAiOpen ? 'var(--highlight-top)' : 'none'
          }}
          onMouseEnter={(e) => {
            if (!isAiOpen) {
              e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
              e.currentTarget.style.borderColor = 'var(--border-muted)';
              e.currentTarget.style.color = 'var(--text-primary)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isAiOpen) {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.borderColor = 'var(--border-subtle)';
              e.currentTarget.style.color = 'var(--text-secondary)';
            }
          }}
        >
          <MessageSquareCode
            size={14}
            strokeWidth={1.5}
            color={isAiOpen ? 'var(--accent-cyan)' : 'currentColor'}
          />
          <span className="navbar-btn-text">AI Tutor</span>
        </button>

        {/* Keyboard Shortcuts */}
        <button
          type="button"
          onClick={openShortcuts}
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard Shortcuts"
          className="cf-btn"
          style={iconBtnStyle()}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
            e.currentTarget.style.borderColor = 'var(--border-muted)';
            e.currentTarget.style.color = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
        >
          <Keyboard size={15} strokeWidth={1.5} />
        </button>

        {/* Feature Walkthrough */}
        <button
          type="button"
          onClick={openOnboarding}
          title="Feature walkthrough"
          aria-label="Feature Walkthrough"
          className="cf-btn"
          style={iconBtnStyle()}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
            e.currentTarget.style.borderColor = 'var(--border-muted)';
            e.currentTarget.style.color = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
        >
          <HelpCircle size={15} strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
};

function navTabStyle(isActive: boolean): React.CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    height: '26px',
    padding: '0 10px',
    fontSize: '12px',
    fontWeight: isActive ? 500 : 400,
    backgroundColor: isActive ? 'var(--bg-surface-active)' : 'transparent',
    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    boxShadow: isActive ? 'var(--highlight-top)' : 'none'
  };
}

function iconBtnStyle(): React.CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    flexShrink: 0,
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    cursor: 'pointer'
  };
}
