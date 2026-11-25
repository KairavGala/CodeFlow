/**
 * CodeFlow — Main Workspace Container Component
 * 
 * Orchestrates multi-panel desktop layout connecting Code Editor,
 * Scopes/Stack/Heap inspector tabs, Console output, and Timeline scrubber.
 */

import React, { useEffect } from 'react';
import { Navbar } from '../navigation/Navbar.js';
import { PlaybackBar } from '../controls/PlaybackBar.js';
import { ErrorBanner } from '../common/ErrorBanner.js';
import { CodeEditor } from '../editor/CodeEditor.js';
import { InspectorPanel } from '../panels/InspectorPanel.js';
import { ExecutionStudio } from '../studio/ExecutionStudio.js';
import { ConsolePanel } from '../panels/ConsolePanel.js';
import { Timeline } from '../panels/Timeline.js';
import { AIAssistantPanel } from '../assistant/AIAssistantPanel.js';
import { Academy } from '../academy/Academy.js';
import { OnboardingModal } from '../common/OnboardingModal.js';
import { KeyboardShortcutsModal } from '../common/KeyboardShortcutsModal.js';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { useAiStore } from '../../store/aiStore.js';
import { useOnboardingStore } from '../../store/onboardingStore.js';

export const Workspace: React.FC = () => {
  const isAiOpen = useAiStore((s) => s.isOpen);
  const workspaceView = useWorkspaceStore((s) => s.workspaceView);
  const setWorkspaceView = useWorkspaceStore((s) => s.setWorkspaceView);
  const runExecution = useWorkspaceStore((s) => s.runExecution);
  const resetExecution = useWorkspaceStore((s) => s.resetExecution);
  const toggleShortcuts = useOnboardingStore((s) => s.toggleShortcuts);

  // Global Keyboard Shortcuts (Ctrl+Enter, Ctrl+Shift+R, Alt+1/2/3, ?)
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

      // Mode switching with Alt+1, Alt+2, Alt+3
      if (e.altKey && e.key === '1') {
        e.preventDefault();
        setWorkspaceView('academy');
        return;
      }
      if (e.altKey && e.key === '2') {
        e.preventDefault();
        setWorkspaceView('studio');
        return;
      }
      if (e.altKey && e.key === '3') {
        e.preventDefault();
        setWorkspaceView('classic');
        return;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [runExecution, resetExecution, setWorkspaceView, toggleShortcuts]);

  const isFocusMode = workspaceView === 'focus';
  const isStudioMode = workspaceView === 'studio';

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

      {/* When in Academy Mode: Render Dedicated Academy Experience */}
      {workspaceView === 'academy' ? (
        <main style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden', position: 'relative' }}>
          <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <Academy />
          </div>
          {isAiOpen && (
            <div className="ai-panel-wrapper" style={{ padding: '8px 8px 8px 0' }}>
              <AIAssistantPanel />
            </div>
          )}
        </main>
      ) : (
        <>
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
              gap: '8px',
              overflow: 'hidden'
            }}
          >
            {/* Upper Split */}
            <div
              style={{
                flex: '1 1 65%',
                minHeight: 0,
                display: 'flex',
                gap: '8px'
              }}
            >
              {/* Left: Code Editor (Hidden in Focus Mode) */}
              {!isFocusMode && (
                <div
                  style={{
                    flex: isStudioMode
                      ? (isAiOpen ? '1 1 34%' : '1 1 42%')
                      : (isAiOpen ? '1 1 38%' : '1 1 54%'),
                    minWidth: '280px',
                    height: '100%'
                  }}
                >
                  <CodeEditor />
                </div>
              )}

              {/* Center: Execution Studio OR Classic Inspector */}
              <div
                style={{
                  flex: isFocusMode
                    ? '1 1 100%'
                    : isStudioMode
                    ? (isAiOpen ? '1 1 42%' : '1 1 58%')
                    : (isAiOpen ? '1 1 32%' : '1 1 46%'),
                  minWidth: 0,
                  height: '100%'
                }}
              >
                {isStudioMode || isFocusMode ? (
                  <ExecutionStudio
                    isFocusMode={isFocusMode}
                    onToggleFocusMode={() =>
                      setWorkspaceView(isFocusMode ? 'studio' : 'focus')
                    }
                  />
                ) : (
                  <InspectorPanel />
                )}
              </div>

              {/* Right: AI Learning Assistant Panel (Hidden in Focus Mode) */}
              {isAiOpen && !isFocusMode && (
                <div className="ai-panel-wrapper">
                  <AIAssistantPanel />
                </div>
              )}
            </div>

            {/* Lower Split: Console (Left) & Execution Timeline (Right) */}
            <div
              style={{
                flex: '0 0 170px',
                minHeight: '130px',
                maxHeight: '220px',
                display: 'flex',
                gap: '8px'
              }}
            >
              {/* Bottom Left: Console Output */}
              <div style={{ flex: '1 1 50%', minWidth: 0, height: '100%' }}>
                <ConsolePanel />
              </div>

              {/* Bottom Right: Timeline Scrubber */}
              <div style={{ flex: '1 1 50%', minWidth: 0, height: '100%' }}>
                <Timeline />
              </div>
            </div>
          </main>
        </>
      )}

      {/* Onboarding Walkthrough Dialog */}
      <OnboardingModal />

      {/* Keyboard Shortcuts Help Dialog */}
      <KeyboardShortcutsModal />
    </div>
  );
};
