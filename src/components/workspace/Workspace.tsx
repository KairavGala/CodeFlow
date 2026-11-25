/**
 * CodeFlow — Main Workspace Container Component (Redesigned)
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
import {
  ChevronUp,
  ChevronDown,
  Terminal,
  Activity,
  Layers
} from 'lucide-react';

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

  // Global Keyboard Shortcuts (Ctrl+Enter, Ctrl+Shift+R, Ctrl+I, Alt+1/2/3/4, ?)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput =
        ['INPUT', 'TEXTAREA'].includes(target?.tagName) ||
        target?.classList?.contains('inputarea');

      // Toggle shortcuts cheatsheet with '?'
      if (e.key === '?' && !isInput && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        toggleShortcuts();
        return;
      }

      // Toggle AI Assistant with Ctrl+I
      if ((e.ctrlKey || e.metaKey) && (e.key === 'i' || e.key === 'I') && !e.shiftKey) {
        e.preventDefault();
        toggleAi();
        return;
      }

      // Execute code with Ctrl+Enter or Cmd+Enter
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runExecution();
        return;
      }

      // Reset execution with Ctrl+Shift+R
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        resetExecution();
        return;
      }

      // Primary view switching with Alt+1, Alt+2, Alt+3, Alt+4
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

  // View normalization
  const isCodeView = workspaceView === 'code';
  const isVisualiseView =
    workspaceView === 'visualise' ||
    workspaceView === 'studio' ||
    workspaceView === 'focus';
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

      {/* 4. Main Multi-Panel Workspace */}
      <main
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          padding: '8px',
          gap: '6px',
          overflow: 'hidden'
        }}
      >
        {/* VIEW 1: CODE (Editor + Studio Split with Collapsible Drawer) */}
        {isCodeView && (
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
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
              {/* Left: Code Editor */}
              <div
                style={{
                  flex: '1 1 44%',
                  minWidth: '280px',
                  height: '100%',
                  overflow: 'hidden'
                }}
              >
                <CodeEditor />
              </div>

              {/* Right: Live Visualisation Studio */}
              <div
                style={{
                  flex: '1 1 56%',
                  minWidth: '320px',
                  height: '100%',
                  overflow: 'hidden'
                }}
              >
                <ExecutionStudio />
              </div>
            </div>

            {/* Lower Area: Collapsible Console & Timeline Drawer */}
            <div
              style={{
                flexShrink: 0,
                backgroundColor: '#0a0e17',
                border: '1px solid #1e293b',
                borderRadius: '6px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              {/* Drawer Toggle Header Strip */}
              <div
                onClick={toggleBottomDrawer}
                style={{
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 10px',
                  backgroundColor: '#0c1220',
                  cursor: 'pointer',
                  userSelect: 'none',
                  fontSize: '11px',
                  color: '#94a3b8'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Terminal size={12} color="#34d399" />
                    <span style={{ fontWeight: 600, color: '#cbd5e1' }}>Console:</span>
                    <span>{logCount} {logCount === 1 ? 'log' : 'logs'}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Activity size={12} color="#38bdf8" />
                    <span style={{ fontWeight: 600, color: '#cbd5e1' }}>Timeline:</span>
                    <span>Step {currentStep + 1} of {totalSteps || 1}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#38bdf8', fontWeight: 600 }}>
                  <span>{isBottomDrawerOpen ? 'Collapse Drawer' : 'Expand Timeline & Console'}</span>
                  {isBottomDrawerOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                </div>
              </div>

              {/* Drawer Content (Shown when expanded) */}
              {isBottomDrawerOpen && (
                <div
                  style={{
                    height: '170px',
                    display: 'flex',
                    gap: '6px',
                    padding: '6px',
                    borderTop: '1px solid #1e293b',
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

        {/* VIEW 2: VISUALISE (Full-Width Dedicated Visualisation Studio) */}
        {isVisualiseView && (
          <div style={{ flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' }}>
            <ExecutionStudio isFocusMode={true} />
          </div>
        )}

        {/* VIEW 3: INSPECT (Full-Width Dedicated Runtime Inspector) */}
        {isInspectView && (
          <div style={{ flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' }}>
            <InspectView />
          </div>
        )}

        {/* VIEW 4: CONSOLE (Full-Width Dedicated Console Terminal) */}
        {isConsoleView && (
          <div style={{ flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' }}>
            <ConsoleView />
          </div>
        )}
      </main>

      {/* Floating Secondary AI Assistant Panel (Drawer Overlay) */}
      {isAiOpen && (
        <div className="ai-panel-wrapper">
          <AIAssistantPanel />
        </div>
      )}

      {/* Onboarding Walkthrough Dialog */}
      <OnboardingModal />

      {/* Keyboard Shortcuts Help Dialog */}
      <KeyboardShortcutsModal />
    </div>
  );
};
