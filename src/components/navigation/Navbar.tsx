/**
 * CodeFlow — Top Navigation Bar Component
 * 
 * Houses brand identity, example program selector, execution state badges,
 * and quick-action buttons.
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
  Sparkles,
  Activity,
  Sliders,
  Keyboard,
  HelpCircle,
  Code2,
  Layers,
  Terminal
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const isExecuting = useWorkspaceStore((s) => s.isExecuting);
  const status = useWorkspaceStore((s) => s.status);
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const currentStep = useWorkspaceStore((s) => s.currentStep);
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

  return (
    <header
      style={{
        height: '48px',
        backgroundColor: '#0a0e17',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        userSelect: 'none',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        gap: '12px'
      }}
    >
      {/* Brand Identity */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
        <div
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '6px',
            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 12px rgba(14, 165, 233, 0.3)'
          }}
        >
          {/* Custom Connected Flow Glyph */}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 12C4 8 7 4 12 4C17 4 20 8 20 12C20 16 17 20 12 20"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="12" cy="12" r="3" fill="#38bdf8" />
            <path d="M12 4L14 8" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 20L10 16" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <span style={{ fontWeight: 700, fontSize: '15px', letterSpacing: '-0.02em', color: '#f1f5f9' }}>
            Code<span style={{ color: '#38bdf8' }}>Flow</span>
          </span>
          <span className="navbar-subtitle" style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>
            v0.4.0 • Visual JavaScript Debugger
          </span>
        </div>
      </div>

      {/* Center Example Programs Dropdown */}
      <div className="hide-on-mobile" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <BookOpen size={14} color="#94a3b8" />
          <span className="navbar-examples-label" style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 500 }}>Examples:</span>
          <select
            onChange={(e) => {
              const selected = EXAMPLE_PROGRAMS.find((p) => p.id === e.target.value);
              if (selected) loadExample(selected.code);
            }}
            defaultValue="pointer-aliasing"
            style={{
              backgroundColor: '#131926',
              border: '1px solid var(--border-subtle)',
              borderRadius: '5px',
              padding: '2px 6px',
              color: '#e2e8f0',
              fontSize: '11px',
              width: '135px',
              maxWidth: '135px',
              height: '28px',
              lineHeight: '22px',
              whiteSpace: 'nowrap',
              textOverflow: 'ellipsis',
              fontFamily: 'inherit',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            {EXAMPLE_PROGRAMS.map((prog) => (
              <option key={prog.id} value={prog.id}>
                {prog.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right Controls & Status Indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        {/* Status Pill */}
        {isExecuting && (
          <div className="badge badge-cyan" style={{ gap: '6px', padding: '3px 8px' }}>
            <Loader2 size={12} className="animate-spin" />
            <span className="navbar-status-badge">Interpreting...</span>
          </div>
        )}

        {!isExecuting && status === 'ready' && (
          <div className="badge badge-emerald navbar-status-badge hide-on-tablet" style={{ gap: '6px', padding: '3px 8px' }}>
            <CheckCircle2 size={12} />
            <span>Ready ({totalSteps} steps)</span>
          </div>
        )}

        {!isExecuting && status === 'error' && (
          <div className="badge badge-rose navbar-status-badge hide-on-tablet" style={{ gap: '6px', padding: '3px 8px' }}>
            <AlertTriangle size={12} />
            <span>{error?.name || 'Error'}</span>
          </div>
        )}

        {!isExecuting && status === 'idle' && (
          <span className="navbar-status-badge" style={{ fontSize: '11px', color: '#64748b' }}>Ready to execute</span>
        )}

        {/* Primary Workspace View Tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#0c1220',
            padding: '2px',
            borderRadius: '7px',
            border: '1px solid #1e293b'
          }}
        >
          <button
            onClick={() => setWorkspaceView('code')}
            title="Code View: Editor & Visualisation Split (Alt+1)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: workspaceView === 'code' ? '#0284c7' : 'transparent',
              color: workspaceView === 'code' ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Code2 size={12} />
            <span className="navbar-mode-text">Code</span>
          </button>

          <button
            onClick={() => setWorkspaceView('visualise')}
            title="Visualise View: Dedicated Full-Width Visualisation Studio (Alt+2)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: workspaceView === 'visualise' || workspaceView === 'studio' || workspaceView === 'focus' ? '#0284c7' : 'transparent',
              color: workspaceView === 'visualise' || workspaceView === 'studio' || workspaceView === 'focus' ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Activity size={12} />
            <span className="navbar-mode-text">Visualise</span>
          </button>

          <button
            onClick={() => setWorkspaceView('inspect')}
            title="Inspect View: Full-Size Scopes, Call Stack & Heap (Alt+3)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: workspaceView === 'inspect' || workspaceView === 'classic' ? '#0284c7' : 'transparent',
              color: workspaceView === 'inspect' || workspaceView === 'classic' ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Layers size={12} />
            <span className="navbar-mode-text">Inspect</span>
          </button>

          <button
            onClick={() => setWorkspaceView('console')}
            title="Console View: Full-Size Output Terminal (Alt+4)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: workspaceView === 'console' ? '#0284c7' : 'transparent',
              color: workspaceView === 'console' ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Terminal size={12} />
            <span className="navbar-mode-text">Console</span>
            {logCount > 0 && (
              <span className="badge badge-emerald" style={{ fontSize: '9px', padding: '0 4px', lineHeight: '14px' }}>
                {logCount}
              </span>
            )}
          </button>
        </div>

        {/* Run Button */}
        <button
          onClick={() => runExecution()}
          disabled={isExecuting}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#0284c7',
            color: '#ffffff',
            border: 'none',
            borderRadius: '5px',
            padding: '5px 10px',
            fontWeight: 600,
            fontSize: '12px',
            cursor: isExecuting ? 'not-allowed' : 'pointer',
            transition: 'background-color 0.15s ease',
            opacity: isExecuting ? 0.7 : 1
          }}
          onMouseEnter={(e) => {
            if (!isExecuting) e.currentTarget.style.backgroundColor = '#0369a1';
          }}
          onMouseLeave={(e) => {
            if (!isExecuting) e.currentTarget.style.backgroundColor = '#0284c7';
          }}
        >
          <Play size={13} fill="#ffffff" />
          <span className="navbar-btn-text">Execute</span>
        </button>

        {/* Reset Button */}
        <button
          onClick={() => resetExecution()}
          title="Reset Workspace"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            backgroundColor: 'transparent',
            color: '#94a3b8',
            border: '1px solid var(--border-subtle)',
            borderRadius: '5px',
            padding: '5px 9px',
            fontSize: '12px',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#475569';
            e.currentTarget.style.color = '#f1f5f9';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            e.currentTarget.style.color = '#94a3b8';
          }}
        >
          <RotateCcw size={13} />
          <span className="navbar-btn-text">Reset</span>
        </button>

        {/* AI Assistant Toggle Button */}
        <button
          onClick={() => toggleAiPanel()}
          title={isAiOpen ? 'Hide AI Assistant' : 'Show AI Assistant'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: isAiOpen ? '#0f1f38' : 'transparent',
            color: isAiOpen ? '#38bdf8' : '#94a3b8',
            border: `1px solid ${isAiOpen ? '#0284c7' : 'var(--border-subtle)'}`,
            borderRadius: '5px',
            padding: '5px 9px',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            if (!isAiOpen) {
              e.currentTarget.style.borderColor = '#0284c7';
              e.currentTarget.style.color = '#38bdf8';
            }
          }}
          onMouseLeave={(e) => {
            if (!isAiOpen) {
              e.currentTarget.style.borderColor = 'var(--border-subtle)';
              e.currentTarget.style.color = '#94a3b8';
            }
          }}
        >
          <Sparkles size={13} color={isAiOpen ? '#38bdf8' : '#94a3b8'} />
          <span className="navbar-btn-text">AI Tutor</span>
        </button>

        {/* Keyboard Shortcuts Button */}
        <button
          onClick={openShortcuts}
          title="Keyboard Shortcuts (?)"
          aria-label="Keyboard Shortcuts"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '28px',
            height: '28px',
            backgroundColor: 'transparent',
            color: '#94a3b8',
            border: '1px solid var(--border-subtle)',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#475569';
            e.currentTarget.style.color = '#f1f5f9';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            e.currentTarget.style.color = '#94a3b8';
          }}
        >
          <Keyboard size={14} />
        </button>

        {/* Walkthrough Tour Button */}
        <button
          onClick={openOnboarding}
          title="Reopen Feature Walkthrough"
          aria-label="Feature Walkthrough"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '28px',
            height: '28px',
            backgroundColor: 'transparent',
            color: '#94a3b8',
            border: '1px solid var(--border-subtle)',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#475569';
            e.currentTarget.style.color = '#f1f5f9';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            e.currentTarget.style.color = '#94a3b8';
          }}
        >
          <HelpCircle size={14} />
        </button>
      </div>
    </header>
  );
};
