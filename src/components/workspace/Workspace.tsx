/**
 * CodeFlow — Main Workspace Container Component
 * 
 * Orchestrates multi-panel desktop layout connecting Code Editor,
 * Scopes/Stack/Heap inspector tabs, Console output, and Timeline scrubber.
 */

import React from 'react';
import { Navbar } from '../navigation/Navbar.js';
import { PlaybackBar } from '../controls/PlaybackBar.js';
import { ErrorBanner } from '../common/ErrorBanner.js';
import { CodeEditor } from '../editor/CodeEditor.js';
import { InspectorPanel } from '../panels/InspectorPanel.js';
import { ConsolePanel } from '../panels/ConsolePanel.js';
import { Timeline } from '../panels/Timeline.js';
import { AIAssistantPanel } from '../assistant/AIAssistantPanel.js';
import { useAiStore } from '../../store/aiStore.js';

export const Workspace: React.FC = () => {
  const isAiOpen = useAiStore((s) => s.isOpen);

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
          gap: '8px',
          overflow: 'hidden'
        }}
      >
        {/* Upper Split: Editor (Left), Inspector (Center), and AI Assistant (Right) */}
        <div
          style={{
            flex: '1 1 65%',
            minHeight: 0,
            display: 'flex',
            gap: '8px'
          }}
        >
          {/* Left: Code Editor */}
          <div style={{ flex: isAiOpen ? '1 1 38%' : '1 1 54%', minWidth: 0, height: '100%' }}>
            <CodeEditor />
          </div>

          {/* Center: Scopes / Call Stack / Heap Inspector */}
          <div style={{ flex: isAiOpen ? '1 1 32%' : '1 1 46%', minWidth: 0, height: '100%' }}>
            <InspectorPanel />
          </div>

          {/* Right: AI Learning Assistant Panel */}
          {isAiOpen && (
            <div style={{ flex: '1 1 30%', minWidth: '260px', maxWidth: '440px', height: '100%' }}>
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
    </div>
  );
};
