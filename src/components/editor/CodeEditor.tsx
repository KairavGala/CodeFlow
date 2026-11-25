/**
 * CodeFlow — Monaco Code Editor Component
 * 
 * Provides interactive JavaScript editing with syntax highlighting,
 * active execution line decoration, and runtime error line indicators.
 */

import React, { useRef, useEffect } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Code2, Play, RotateCcw } from 'lucide-react';

const MonacoEditor: any = Editor;

export const CodeEditor: React.FC = () => {
  const sourceCode = useWorkspaceStore((s) => s.sourceCode);
  const setSourceCode = useWorkspaceStore((s) => s.setSourceCode);
  const activeLine = useWorkspaceStore((s) => s.activeLine);
  const errorLine = useWorkspaceStore((s) => s.errorLine);
  const isExecuting = useWorkspaceStore((s) => s.isExecuting);
  const runExecution = useWorkspaceStore((s) => s.runExecution);
  const resetExecution = useWorkspaceStore((s) => s.resetExecution);

  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsRef = useRef<string[]>([]);

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Define custom dark theme for CodeFlow
    monaco.editor.defineTheme('codeflow-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
        { token: 'keyword', foreground: '38bdf8', fontStyle: 'bold' },
        { token: 'string', foreground: '34d399' },
        { token: 'number', foreground: 'f59e0b' },
        { token: 'identifier', foreground: 'f1f5f9' },
        { token: 'delimiter', foreground: '94a3b8' }
      ],
      colors: {
        'editor.background': '#0b0f17',
        'editor.foreground': '#f1f5f9',
        'editorCursor.foreground': '#38bdf8',
        'editor.lineHighlightBackground': '#111827',
        'editorLineNumber.foreground': '#475569',
        'editorLineNumber.activeForeground': '#94a3b8',
        'editor.selectionBackground': '#1e293b',
        'editor.inactiveSelectionBackground': '#162032'
      }
    });

    monaco.editor.setTheme('codeflow-dark');
  };

  // Synchronize execution line / error line decorations
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return;

    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const newDecorations = [];

    if (errorLine && errorLine > 0) {
      newDecorations.push({
        range: new monaco.Range(errorLine, 1, errorLine, 1),
        options: {
          isWholeLine: true,
          className: 'monaco-error-line',
          glyphMarginClassName: 'monaco-error-glyph'
        }
      });
      editor.revealLineInCenterIfOutsideViewport(errorLine);
    } else if (activeLine && activeLine > 0) {
      newDecorations.push({
        range: new monaco.Range(activeLine, 1, activeLine, 1),
        options: {
          isWholeLine: true,
          className: 'monaco-execution-line',
          glyphMarginClassName: 'monaco-execution-glyph'
        }
      });
      editor.revealLineInCenterIfOutsideViewport(activeLine);
    }

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations);
  }, [activeLine, errorLine]);

  return (
    <div className="panel-container" style={{ flex: 1, height: '100%' }}>
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Code2 size={15} color="#38bdf8" />
          <span>Source Code</span>
          <span className="badge badge-cyan">JavaScript</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => runExecution()}
            disabled={isExecuting}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 10px',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '4px',
              fontWeight: 600,
              fontSize: '11px',
              cursor: isExecuting ? 'not-allowed' : 'pointer',
              opacity: isExecuting ? 0.6 : 1
            }}
          >
            <Play size={12} fill="#ffffff" />
            <span>{isExecuting ? 'Running...' : 'Run'}</span>
          </button>
          <button
            onClick={() => resetExecution()}
            title="Reset Workspace"
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '4px',
              background: 'transparent',
              border: '1px solid var(--border-subtle)',
              borderRadius: '4px',
              color: 'var(--text-secondary)',
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <MonacoEditor
          height="100%"
          language="javascript"
          theme="vs-dark"
          value={sourceCode}
          onChange={(val?: string) => setSourceCode(val || '')}
          onMount={handleEditorMount}
          options={{
            fontFamily: 'var(--font-mono)',
            fontSize: 13,
            lineHeight: 20,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            glyphMargin: true,
            renderLineHighlight: 'all',
            cursorBlinking: 'smooth',
            overviewRulerBorder: false,
            folding: true,
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8
            }
          }}
        />
      </div>
    </div>
  );
};
