/**
 * CodeFlow — Main Workspace Container Component
 *
 * Spacious, tab-driven visual execution workspace supporting:
 * 1. CODE: Monaco Editor & Execution Studio side-by-side with collapsible bottom drawer
 * 2. VISUALISE: Dedicated full-width Execution Studio canvas
 * 3. INSPECT: Full-size Scopes, Call Stack & Heap Memory state inspection
 * 4. CONSOLE: Full-size standard output and error diagnostic terminal
 */

import React, { useEffect } from 'react';
import { Navbar } from '../navigation/Navbar.js';
import { PlaybackBar } from '../controls/PlaybackBar.js';
import { ErrorBanner } from '../common/ErrorBanner.js';
import { CodeEditor } from '../editor/CodeEditor.js';
import { ExecutionStudio } from '../studio/ExecutionStudio.js';
import { InspectView } from '../panels/InspectView.js';
import { ConsoleView } from '../panels/ConsoleView.js';
import { ConsolePanel } from '../panels/ConsolePanel.js';
import { Timeline } from '../panels/Timeline.js';
import { AIAssistantPanel } from '../assistant/AIAssistantPanel.js';
import { OnboardingModal } from '../common/OnboardingModal.js';
import { KeyboardShortcutsModal } from '../common/KeyboardShortcutsModal.js';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { useAiStore } from '../../store/aiStore.js';
import { useOnboardingStore } from '../../store/onboardingStore.js';
import { ChevronUp, ChevronDown, Terminal, Activity } from 'lucide-react';

export const Workspace: React.FC = () => {
  const isAiOpen = useAiStore((s) => s.isOpen);
  const toggleAi = useAiStore((s) => s.togglePanel);
  const workspaceView = useWorkspaceStore((s) => s.workspaceView);
  const setWorkspaceView = useWorkspaceStore((s) => s.setWorkspaceView);
  const isBottomDrawerOpen = useWorkspaceStore((s) => s.isBottomDrawerOpen);
  const toggleBottomDrawer = useWorkspaceStore((s) => s.toggleBottomDrawer);
  const runExecution = useWorkspaceStore((s) => s.runExecution);
  const resetExecution = useWorkspaceStore((s) => s.resetExecution);
  const toggleShortcuts = useOnboardingStore((s) => s.toggleShortcuts);

  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const currentStep = useWorkspaceStore((s) => s.currentStep);
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const logCount = currentSnapshot?.consoleOutput?.length || 0;

  // On compact mobile screens (< 768px), start with the bottom drawer collapsed so Editor & Studio remain usable (F23)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      if (useWorkspaceStore.getState().isBottomDrawerOpen) {
        useWorkspaceStore.getState().toggleBottomDrawer();
      }
    }
  }, []);

  // Global Keyboard Shortcuts (Ctrl+Enter, Ctrl+Shift+R, Ctrl+I, Alt+1/2/3/4, ?)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput =
        ['INPUT', 'TEXTAREA'].includes(target?.tagName) ||
        target?.classList?.contains('inputarea');

      if (e.key === '?' && !isInput && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        toggleShortcuts();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 'i' || e.key === 'I') && !e.shiftKey) {
        e.preventDefault();
        toggleAi();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runExecution();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        resetExecution();
        return;
      }

      if (e.altKey && e.key === '1') {
        e.preventDefault();
        setWorkspaceView('code');
        return;
      }
      if (e.altKey && e.key === '2') {
        e.preventDefault();
        setWorkspaceView('visualise');
        return;
      }
      if (e.altKey && e.key === '3') {
        e.preventDefault();
        setWorkspaceView('inspect');
        return;
      }
      if (e.altKey && e.key === '4') {
        e.preventDefault();
        setWorkspaceView('console');
        return;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [runExecution, resetExecution, setWorkspaceView, toggleShortcuts, toggleAi]);

  const isCodeView = workspaceView === 'code';
  const isVisualiseView =
    workspaceView === 'visualise' || workspaceView === 'studio' || workspaceView === 'focus';
  const isInspectView = workspaceView === 'inspect' || workspaceView === 'classic';
  const isConsoleView = workspaceView === 'console';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        width: '100vw',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-canvas)'
      }}
    >
      {/* 1. Header Navigation */}
      <Navbar />

      {/* 2. Playback Stepping Controls */}
      <PlaybackBar />

      {/* 3. Error Diagnostic Banner (if active) */}
      <ErrorBanner />

      {/* 4. Main Multi-Panel Workspace + Dockable AI Tutor Shell */}
      <div
        className="workspace-body"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <main
          className="workspace-main"
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            padding: '8px',
            gap: '8px',
            overflow: 'hidden'
          }}
        >
          {/* VIEW 1: CODE (Editor + Studio Split with Collapsible Drawer) */}
          {isCodeView && (
            <div
              className="workspace-code-column"
              style={{
                flex: 1,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                overflow: 'hidden'
              }}
            >
              {/* Upper Split: Code Editor (44%) + Execution Studio (56%) */}
              <div
                className="workspace-code-split"
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: 'flex',
                  gap: '8px',
                  overflow: 'hidden'
                }}
              >
                <div
                  className="workspace-editor-pane"
                  style={{
                    flex: '1 1 44%',
                    minWidth: 0,
                    height: '100%',
                    overflow: 'hidden'
                  }}
                >
                  <CodeEditor />
                </div>

                <div
                  className="workspace-studio-pane"
                  style={{
                    flex: '1 1 56%',
                    minWidth: 0,
                    height: '100%',
                    overflow: 'hidden'
                  }}
                >
                  <ExecutionStudio />
                </div>
              </div>

              {/* Lower Area: Collapsible Console & Timeline Drawer */}
              <div
                className="workspace-bottom-drawer"
                style={{
                  flexShrink: 0,
                  backgroundColor: 'var(--bg-panel)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <button
                  type="button"
                  aria-expanded={isBottomDrawerOpen}
                  onClick={toggleBottomDrawer}
                  className="cf-btn"
                  style={{
                    height: '32px',
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 12px',
                    backgroundColor: 'var(--bg-panel-header)',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: 'var(--text-secondary)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Terminal size={13} strokeWidth={1.5} color="var(--accent-emerald)" />
                      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Console</span>
                      <span className="tabular-nums" style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                        {logCount} {logCount === 1 ? 'log' : 'logs'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Activity size={13} strokeWidth={1.5} color="var(--accent-cyan)" />
                      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Timeline</span>
                      <span className="tabular-nums" style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                        {totalSteps > 0 ? `${currentStep + 1}/${totalSteps}` : '0/0'}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontWeight: 500, flexShrink: 0 }}>
                    <span className="hide-on-mobile">{isBottomDrawerOpen ? 'Collapse' : 'Expand timeline & console'}</span>
                    {isBottomDrawerOpen ? (
                      <ChevronDown size={14} strokeWidth={1.5} />
                    ) : (
                      <ChevronUp size={14} strokeWidth={1.5} />
                    )}
                  </div>
                </button>

                {isBottomDrawerOpen && (
                  <div
                    className="workspace-drawer-content"
                    style={{
                      height: '168px',
                      display: 'flex',
                      gap: '8px',
                      padding: '8px',
                      borderTop: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-canvas)',
                      overflow: 'hidden'
                    }}
                  >
                    <div style={{ flex: '1 1 50%', minWidth: 0, height: '100%' }}>
                      <ConsolePanel />
                    </div>
                    <div style={{ flex: '1 1 50%', minWidth: 0, height: '100%' }}>
                      <Timeline />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 2: VISUALISE */}
          {isVisualiseView && (
            <div style={{ flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' }}>
              <ExecutionStudio isFocusMode={true} />
            </div>
          )}

          {/* VIEW 3: INSPECT */}
          {isInspectView && (
            <div style={{ flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' }}>
              <InspectView />
            </div>
          )}

          {/* VIEW 4: CONSOLE */}
          {isConsoleView && (
            <div style={{ flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' }}>
              <ConsoleView />
            </div>
          )}
        </main>

        {/* Responsive AI Assistant Drawer: docked >= 1280px, dismissible overlay < 1280px (F9) */}
        {isAiOpen && (
          <aside id="ai-tutor-drawer" aria-label="AI Tutor" className="ai-panel-wrapper">
            <AIAssistantPanel />
          </aside>
        )}
      </div>

      {/* Dialogs */}
      <OnboardingModal />
      <KeyboardShortcutsModal />
    </div>
  );
};
