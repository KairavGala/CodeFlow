/**
 * CodeFlow Academy — Lesson Interactive Experiment Component
 * 
 * Provides an editable Monaco sandbox preloaded with lesson code,
 * step-by-step playback controls, live variable/stack/heap inspection,
 * and direct bridge to Execution Studio.
 */

import React, { useRef, useEffect } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { useAcademyStore } from '../../store/academyStore.js';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { getLessonById } from '../../academy/curriculum.js';
import {
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Terminal,
  Activity,
  Layers,
  Database
} from 'lucide-react';

const MonacoEditor: any = Editor;

export const LessonExperiment: React.FC = () => {
  const currentLessonId = useAcademyStore((s) => s.currentLessonId);
  const lessonCode = useAcademyStore((s) => s.lessonCode);
  const setLessonCode = useAcademyStore((s) => s.setLessonCode);
  const resetLessonCode = useAcademyStore((s) => s.resetLessonCode);
  const isExecuting = useAcademyStore((s) => s.isExecuting);
  const session = useAcademyStore((s) => s.session);
  const currentStep = useAcademyStore((s) => s.currentStep);
  const totalSteps = useAcademyStore((s) => s.totalSteps);
  const currentSnapshot = useAcademyStore((s) => s.currentSnapshot);
  const currentEvent = useAcademyStore((s) => s.currentEvent);
  const runLessonCode = useAcademyStore((s) => s.runLessonCode);
  const stepForward = useAcademyStore((s) => s.stepForward);
  const stepBackward = useAcademyStore((s) => s.stepBackward);

  const loadExampleInWorkspace = useWorkspaceStore((s) => s.loadExample);
  const runWorkspaceExecution = useWorkspaceStore((s) => s.runExecution);
  const setWorkspaceView = useWorkspaceStore((s) => s.setWorkspaceView);

  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsRef = useRef<string[]>([]);

  const lesson = getLessonById(currentLessonId);

  // Active line highlight in Monaco
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return;

    const line = currentSnapshot?.location?.line ?? currentEvent?.location?.line ?? null;
    if (line !== null && line > 0) {
      decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, [
        {
          range: new monacoRef.current.Range(line, 1, line, 1),
          options: {
            isWholeLine: true,
            className: 'active-exec-line',
            glyphMarginClassName: 'active-exec-glyph'
          }
        }
      ]);
      editorRef.current.revealLineInCenter(line);
    } else {
      decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, []);
    }
  }, [currentStep, currentSnapshot, currentEvent]);

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
  };

  const handleOpenInStudio = () => {
    loadExampleInWorkspace(lessonCode);
    setWorkspaceView('studio');
    runWorkspaceExecution();
  };

  // Extract variables from the current environment
  const bindingsList: Array<{ name: string; value: any; kind: string }> = [];
  if (currentSnapshot) {
    for (const env of Object.values(currentSnapshot.environments)) {
      for (const [name, b] of Object.entries(env.bindings)) {
        bindingsList.push({ name, value: b.value, kind: b.kind });
      }
    }
  }

  // Extract console logs up to current step
  const consoleLogs = session ? session.getConsoleOutputAt(currentStep) : [];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        gap: '8px',
        overflow: 'hidden'
      }}
    >
      {/* Experiment Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#0f172a',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          padding: '8px 12px',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Run Button */}
          <button
            onClick={() => runLessonCode()}
            disabled={isExecuting}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '5px',
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: isExecuting ? 'not-allowed' : 'pointer'
            }}
          >
            <Play size={12} fill="#ffffff" />
            <span>{isExecuting ? 'Interpreting...' : 'Run Code'}</span>
          </button>

          {/* Reset Code */}
          <button
            onClick={resetLessonCode}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              backgroundColor: '#1e293b',
              color: '#94a3b8',
              border: '1px solid #334155',
              borderRadius: '5px',
              padding: '6px 10px',
              fontSize: '12px',
              cursor: 'pointer'
            }}
            title="Reset code to original lesson starter"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>

          {/* Step Controls */}
          {session && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                marginLeft: '12px',
                paddingLeft: '12px',
                borderLeft: '1px solid #1e293b'
              }}
            >
              <button
                onClick={stepBackward}
                disabled={currentStep <= 0}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '26px',
                  height: '26px',
                  backgroundColor: '#1e293b',
                  color: currentStep > 0 ? '#f1f5f9' : '#475569',
                  border: '1px solid #334155',
                  borderRadius: '4px',
                  cursor: currentStep > 0 ? 'pointer' : 'not-allowed'
                }}
              >
                <ChevronLeft size={14} />
              </button>

              <span style={{ fontSize: '11px', color: '#cbd5e1', fontWeight: 600, padding: '0 6px' }}>
                Step {currentStep} / {totalSteps > 0 ? totalSteps - 1 : 0}
              </span>

              <button
                onClick={stepForward}
                disabled={currentStep >= totalSteps - 1}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '26px',
                  height: '26px',
                  backgroundColor: '#1e293b',
                  color: currentStep < totalSteps - 1 ? '#f1f5f9' : '#475569',
                  border: '1px solid #334155',
                  borderRadius: '4px',
                  cursor: currentStep < totalSteps - 1 ? 'pointer' : 'not-allowed'
                }}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Studio Bridge Button */}
        <button
          onClick={handleOpenInStudio}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: 'rgba(56, 189, 248, 0.1)',
            color: '#38bdf8',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '5px',
            padding: '6px 12px',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer'
          }}
          title="Open this lesson in full Execution Studio with animated memory and timeline"
        >
          <Activity size={12} />
          <span>Open in Execution Studio</span>
          <ExternalLink size={11} />
        </button>
      </div>

      {/* Main Split: Editor (Left) & Inspector/Console (Right) */}
      <div
        style={{
          display: 'flex',
          flex: 1,
          minHeight: 0,
          gap: '8px'
        }}
      >
        {/* Monaco Editor Container */}
        <div
          style={{
            flex: '1 1 55%',
            minWidth: 0,
            height: '100%',
            backgroundColor: '#0a0e17',
            border: '1px solid #1e293b',
            borderRadius: '8px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div
            style={{
              padding: '6px 12px',
              backgroundColor: '#0f172a',
              borderBottom: '1px solid #1e293b',
              fontSize: '11px',
              fontWeight: 600,
              color: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <span>Interactive JavaScript Sandbox (Editable)</span>
            <span style={{ fontSize: '10px', color: '#64748b' }}>Deterministic Subset</span>
          </div>
          <div style={{ flex: 1, minHeight: 0 }}>
            <MonacoEditor
              height="100%"
              language="javascript"
              theme="codeflow-dark"
              value={lessonCode}
              onChange={(newVal: string | undefined) => setLessonCode(newVal || '')}
              onMount={handleEditorMount}
              options={{
                fontSize: 13,
                fontFamily: 'var(--font-mono, "Fira Code", monospace)',
                minimap: { enabled: false },
                lineNumbers: 'on',
                renderLineHighlight: 'all',
                scrollBeyondLastLine: false,
                tabSize: 2,
                automaticLayout: true
              }}
            />
          </div>
        </div>

        {/* Live Runtime Inspector & Console (Right) */}
        <div
          style={{
            flex: '1 1 45%',
            minWidth: 0,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {/* Step Description & Active Event */}
          {currentEvent && (
            <div
              style={{
                backgroundColor: '#0f172a',
                border: '1px solid #1e293b',
                borderRadius: '6px',
                padding: '8px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexShrink: 0
              }}
            >
              <Activity size={13} color="#38bdf8" />
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <span style={{ fontSize: '10px', fontWeight: 600, color: '#38bdf8', marginRight: '6px' }}>
                  {currentEvent.type.toUpperCase()}
                </span>
                <span style={{ fontSize: '12px', color: '#f1f5f9' }}>
                  {currentEvent.description}
                </span>
              </div>
            </div>
          )}

          {/* Variables & State Inspector */}
          <div
            style={{
              flex: '1 1 60%',
              minHeight: 0,
              backgroundColor: '#0a0e17',
              border: '1px solid #1e293b',
              borderRadius: '8px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                padding: '6px 12px',
                backgroundColor: '#0f172a',
                borderBottom: '1px solid #1e293b',
                fontSize: '11px',
                fontWeight: 600,
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Layers size={12} color="#38bdf8" />
              <span>Runtime Variables ({bindingsList.length})</span>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
              {bindingsList.length === 0 ? (
                <div style={{ padding: '16px', textAlign: 'center', color: '#64748b', fontSize: '11px' }}>
                  {session ? 'No variables declared at this step' : 'Click "Run Code" to inspect variables'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {bindingsList.map((binding, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 8px',
                        backgroundColor: '#111827',
                        borderRadius: '4px',
                        border: '1px solid #1f2937',
                        fontSize: '12px',
                        fontFamily: 'monospace'
                      }}
                    >
                      <span style={{ color: '#38bdf8', fontWeight: 600 }}>{binding.name}</span>
                      <span style={{ color: '#34d399' }}>
                        {typeof binding.value === 'object' && binding.value !== null
                          ? JSON.stringify(binding.value)
                          : String(binding.value)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Console Output */}
          <div
            style={{
              flex: '0 0 130px',
              backgroundColor: '#0a0e17',
              border: '1px solid #1e293b',
              borderRadius: '8px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                padding: '6px 12px',
                backgroundColor: '#0f172a',
                borderBottom: '1px solid #1e293b',
                fontSize: '11px',
                fontWeight: 600,
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Terminal size={12} color="#10b981" />
              <span>Console Logs</span>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '8px 12px',
                fontFamily: 'monospace',
                fontSize: '11px',
                color: '#e2e8f0',
                backgroundColor: '#060910'
              }}
            >
              {consoleLogs.length === 0 ? (
                <span style={{ color: '#475569' }}>No console.log output</span>
              ) : (
                consoleLogs.map((log, idx) => (
                  <div key={idx} style={{ padding: '2px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    {log.raw}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
