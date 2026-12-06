/**
 * CodeFlow — Call Stack Panel Component
 *
 * Renders active stack frames, recursive invocations, call sites,
 * and highlights the top active execution context.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Layers2, MapPin, Terminal } from 'lucide-react';

export interface CallStackPanelProps {
  hideHeader?: boolean;
  callStackOverride?: NonNullable<ReturnType<typeof useWorkspaceStore.getState>['currentSnapshot']>['callStack'];
}

export const CallStackPanel: React.FC<CallStackPanelProps> = ({
  hideHeader = false,
  callStackOverride
}) => {
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const callStack = callStackOverride ?? currentSnapshot?.callStack ?? [];

  return (
    <div className="panel-container" style={{ flex: 1, height: '100%' }}>
      {!hideHeader && (
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers2 size={14} strokeWidth={1.5} color="var(--accent-purple)" />
            <span style={{ color: 'var(--text-primary)' }}>Call stack</span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {callStack.length === 0
              ? 'Global frame'
              : `${callStack.length} ${callStack.length === 1 ? 'frame' : 'frames'} (depth ${callStack.length})`}
          </span>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {callStack.length === 0 ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 12px',
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px'
            }}
          >
            <Terminal size={15} strokeWidth={1.5} color="var(--accent-cyan)" />
            <div>
              <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                (global context)
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Top-level program execution frame
              </div>
            </div>
          </div>
        ) : (
          [...callStack].reverse().map((frame, index) => {
            const isTop = index === 0;

            return (
              <div
                key={frame.frameId}
                style={{
                  padding: '10px 12px',
                  backgroundColor: isTop ? 'rgba(167, 139, 250, 0.08)' : 'var(--bg-canvas)',
                  border: `1px solid ${isTop ? 'rgba(167, 139, 250, 0.45)' : 'var(--border-subtle)'}`,
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 500,
                        color: isTop ? '#d8b4fe' : 'var(--text-primary)',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      {frame.functionName}()
                    </span>
                    {isTop && <span className="badge badge-purple">Active</span>}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
                    {frame.frameId} · {frame.environmentId}
                  </div>
                </div>

                {frame.callLocation && (
                  <div
                    className="tabular-nums"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      color: 'var(--text-secondary)',
                      fontFamily: 'var(--font-mono)',
                      flexShrink: 0
                    }}
                  >
                    <MapPin size={12} strokeWidth={1.5} color="var(--accent-cyan)" />
                    <span>L{frame.callLocation.line}</span>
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
