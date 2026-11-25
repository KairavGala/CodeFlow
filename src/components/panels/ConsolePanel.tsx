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
          <Terminal size={14} color="#34d399" />
          <span>Console Output</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '10px', color: '#64748b', fontFamily: 'var(--font-mono)' }}>
            {logs.length} {logs.length === 1 ? 'log' : 'logs'}
          </span>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '8px 12px',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
          backgroundColor: '#090d14',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px'
        }}
      >
        {logs.length === 0 ? (
          <div
            style={{
              padding: '16px 8px',
              color: '#475569',
              fontStyle: 'italic',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Ban size={13} />
            <span>No console output recorded at this step.</span>
          </div>
        ) : (
          logs.map((log, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                padding: '2px 0',
                borderBottom: '1px solid rgba(255, 255, 255, 0.03)'
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  color: '#475569',
                  userSelect: 'none',
                  minWidth: '24px'
                }}
              >
                &gt;
              </span>
              <span style={{ color: '#f1f5f9', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {log.raw}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
