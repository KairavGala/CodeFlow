/**
 * CodeFlow — Call Stack Panel Component
 * 
 * Renders active stack frames, recursive invocations, call sites,
 * and highlights the top active execution context.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Layers2, MapPin, Terminal } from 'lucide-react';

export const CallStackPanel: React.FC = () => {
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const callStack = currentSnapshot?.callStack || [];

  return (
    <div className="panel-container" style={{ flex: 1, height: '100%' }}>
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Layers2 size={14} color="#a855f7" />
          <span>Call Stack</span>
        </div>
        <span style={{ fontSize: '10px', color: '#64748b' }}>
          Depth: {callStack.length + 1}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {callStack.length === 0 ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 10px',
              backgroundColor: '#0d131f',
              border: '1px solid var(--border-subtle)',
              borderRadius: '5px'
            }}
          >
            <Terminal size={14} color="#38bdf8" />
            <div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                (global context)
              </div>
              <div style={{ fontSize: '10px', color: '#64748b' }}>
                Main top-level program script
              </div>
            </div>
          </div>
        ) : (
          // Reverse order: top of stack (most recently pushed) at top
          [...callStack].reverse().map((frame, index) => {
            const isTop = index === 0;

            return (
              <div
                key={frame.frameId}
                style={{
                  padding: '8px 10px',
                  backgroundColor: isTop ? 'rgba(168, 85, 247, 0.1)' : '#0d131f',
                  border: `1px solid ${isTop ? '#a855f7' : 'var(--border-subtle)'}`,
                  borderRadius: '5px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: isTop ? '#c084fc' : '#e2e8f0',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      {frame.functionName}()
                    </span>
                    {isTop && (
                      <span className="badge badge-purple" style={{ fontSize: '8px' }}>
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                    Frame: {frame.frameId} • Env: {frame.environmentId}
                  </div>
                </div>

                {frame.callLocation && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                      fontSize: '10px',
                      color: '#94a3b8',
                      fontFamily: 'var(--font-mono)'
                    }}
                  >
                    <MapPin size={11} color="#38bdf8" />
                    <span>Ln {frame.callLocation.line}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
