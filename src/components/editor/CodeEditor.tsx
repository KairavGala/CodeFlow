/**
 * CodeFlow — Monaco Code Editor Component
 *
 * Provides interactive JavaScript editing with syntax highlighting,
 * active execution line decoration, and runtime error line indicators.
 */

import React, { useRef, useEffect } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Code2 } from 'lucide-react';

const MonacoEditor: any = Editor;

export const CodeEditor: React.FC = () => {
  const sourceCode = useWorkspaceStore((s) => s.sourceCode);
  const setSourceCode = useWorkspaceStore((s) => s.setSourceCode);
  const activeLine = useWorkspaceStore((s) => s.activeLine);
  const errorLine = useWorkspaceStore((s) => s.errorLine);
  const isTraceStale = useWorkspaceStore((s) => s.isTraceStale);

  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsRef = useRef<string[]>([]);

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    monaco.editor.defineTheme('codeflow-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '8b9099' },
        { token: 'keyword', foreground: '7dd3fc' },
        { token: 'string', foreground: '6ee7b7' },
        { token: 'number', foreground: 'f3c669' },
        { token: 'identifier', foreground: 'ededed' },
        { token: 'delimiter', foreground: 'a1a1a6' }
      ],
      colors: {
        'editor.background': '#19191b',
        'editor.foreground': '#ededed',
        'editorCursor.foreground': '#38bdf8',
        'editor.lineHighlightBackground': '#202024',
        'editorLineNumber.foreground': '#85858b',
        'editorLineNumber.activeForeground': '#c4c4ca',
        'editor.selectionBackground': '#2c2c32',
        'editor.inactiveSelectionBackground': '#232326'
      }
    });

    monaco.editor.setTheme('codeflow-dark');
  };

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
          <Code2 size={15} strokeWidth={1.5} color="var(--text-secondary)" />
          <span style={{ color: 'var(--text-primary)' }}>Source code</span>
          <span className="badge badge-neutral">JS</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
          {isTraceStale ? (
            <span style={{ color: '#f3c669', fontFamily: 'var(--font-mono)' }}>Edited · Ctrl+Enter to run</span>
          ) : (
            <span className="hide-on-mobile">Ctrl+Enter to execute</span>
          )}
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
            padding: { top: 8 },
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
