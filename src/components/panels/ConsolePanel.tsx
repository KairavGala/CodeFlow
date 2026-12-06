/**
 * CodeFlow — Execution Console Output Panel
 *
 * Displays stdout captured strictly up to the current execution snapshot step.
 * Automatically synchronizes with forward and backward timeline stepping.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Terminal, Ban } from 'lucide-react';

export const ConsolePanel: React.FC = () => {
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const logs = currentSnapshot?.consoleOutput || [];

  return (
    <div className="panel-container" style={{ flex: 1, height: '100%' }}>
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Terminal size={14} strokeWidth={1.5} color="var(--accent-emerald)" />
          <span style={{ color: 'var(--text-primary)' }}>Console output</span>
        </div>
        <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          {logs.length} {logs.length === 1 ? 'log' : 'logs'}
        </span>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '8px 12px',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
          backgroundColor: 'var(--bg-canvas)',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px'
        }}
      >
        {logs.length === 0 ? (
          <div
            style={{
              padding: '12px 4px',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-ui)',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Ban size={13} strokeWidth={1.5} />
            <span>No console output recorded at this step</span>
          </div>
        ) : (
          logs.map((log, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                padding: '4px 0',
                borderBottom: '1px solid var(--border-subtle)'
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  userSelect: 'none',
                  minWidth: '16px'
                }}
              >
                &gt;
              </span>
              <span style={{ color: 'var(--text-primary)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {log.raw}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
