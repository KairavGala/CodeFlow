/**
 * CodeFlow — Function & Recursion Visualiser
 *
 * Visualises function activation frames, caller-to-callee links,
 * parameter bindings, return values, and recursive call trees.
 */

import React from 'react';
import { VisualFunctionFrame, VisualRecursionNode } from '../../visualisation/types.js';
import { formatRuntimeValue } from '../../utils/formatTelemetry.js';
import { Layers, ArrowUp, CornerDownLeft, GitPullRequest, GitMerge } from 'lucide-react';

interface FunctionVisualiserProps {
  callStack: VisualFunctionFrame[];
  activeFunction: VisualFunctionFrame | null;
  recursionTree: VisualRecursionNode[];
  isRecursive: boolean;
  onJumpToStep?: (step: number) => void;
}

export const FunctionVisualiser: React.FC<FunctionVisualiserProps> = ({
  callStack,
  activeFunction,
  recursionTree,
  isRecursive,
  onJumpToStep
}) => {
  if (callStack.length === 0 && recursionTree.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: 'var(--text-muted)',
          fontSize: '12px',
          gap: '8px',
          padding: '24px'
        }}
      >
        <Layers size={24} strokeWidth={1.5} color="var(--text-muted)" />
        <div style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Global execution scope</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Call a function to inspect call stack frames and local parameters
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: '12px',
        padding: '16px',
        overflowY: 'auto'
      }}
    >
      {/* 1. Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-surface-active)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Layers size={15} strokeWidth={1.5} color="var(--accent-purple)" />
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
              {isRecursive ? 'Recursion & call stack' : 'Call stack frames'}
            </div>
            <div className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {callStack.length} {callStack.length === 1 ? 'frame' : 'frames'} active · {activeFunction?.functionName || 'global'}()
            </div>
          </div>
        </div>

        {isRecursive && (
          <span className="badge badge-purple">Recursive</span>
        )}
      </div>

      {/* 2. Call Stack Frames (active top-first, consistent with CallStackPanel F2) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Active call frames (top first)
        </div>

        {[...callStack].reverse().map((frame, index, reversedFrames) => {
          const isTop = index === 0;
          const localsCount = Object.keys(frame.localVariables).length;

          return (
            <React.Fragment key={frame.frameId}>
              <div
                style={{
                  backgroundColor: isTop ? 'rgba(167, 139, 250, 0.08)' : 'var(--bg-canvas)',
                  border: `1px solid ${isTop ? 'rgba(167, 139, 250, 0.45)' : 'var(--border-subtle)'}`,
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      #{frame.depth + 1}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                        fontWeight: 500,
                        color: isTop ? '#d8b4fe' : 'var(--text-primary)'
                      }}
                    >
                      {frame.functionName}()
                    </span>
                    {isTop && <span className="badge badge-purple">Active</span>}
                  </div>

                  {frame.callSiteLine && (
                    <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      L{frame.callSiteLine}
                    </span>
                  )}
                </div>

                {localsCount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '10px',
                      backgroundColor: 'var(--bg-panel)',
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    {Object.entries(frame.localVariables).map(([k, v]) => (
                      <div
                        key={k}
                        style={{
                          fontSize: '11.5px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontFamily: 'var(--font-mono)'
                        }}
                      >
                        <span style={{ color: 'var(--accent-cyan)' }}>{k}:</span>
                        <span style={{ color: 'var(--text-primary)' }}>{formatRuntimeValue(v)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {frame.isReturning && frame.returnValue !== undefined && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      color: '#6ee7b7',
                      backgroundColor: 'rgba(76, 195, 138, 0.12)',
                      border: '1px solid rgba(76, 195, 138, 0.25)',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 500
                    }}
                  >
                    <CornerDownLeft size={13} strokeWidth={1.5} />
                    <span>Returning {formatRuntimeValue(frame.returnValue)}</span>
                  </div>
                )}
              </div>

              {index < reversedFrames.length - 1 && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <ArrowUp size={14} strokeWidth={1.5} color="var(--text-muted)" aria-hidden="true" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* 3. Recursion Tree */}
      {isRecursive && recursionTree.length > 0 && (
        <div style={{ marginTop: '4px' }}>
          <div
            style={{
              fontSize: '12px',
              fontWeight: 500,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <GitMerge size={13} strokeWidth={1.5} />
            <span>Recursion call tree</span>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '10px',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            {recursionTree.map((node) => {
              const isActive = node.status === 'active';
              const formattedArgs = Array.isArray(node.args)
                ? node.args.map((a) => formatRuntimeValue(a)).join(', ')
                : Object.values(node.args || {}).map((a) => formatRuntimeValue(a)).join(', ');

              return (
                <button
                  type="button"
                  key={node.id}
                  onClick={() => onJumpToStep?.(node.stepIndex)}
                  title="Jump to this recursive call"
                  className="cf-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    marginLeft: `${node.depth * 16}px`,
                    backgroundColor: isActive ? 'rgba(167, 139, 250, 0.14)' : 'var(--bg-panel)',
                    border: `1px solid ${isActive ? 'rgba(167, 139, 250, 0.5)' : 'var(--border-subtle)'}`,
                    borderRadius: '6px',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    fontSize: '11.5px',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <GitPullRequest size={12} strokeWidth={1.5} color="var(--accent-purple)" />
                    <span style={{ fontFamily: 'var(--font-mono)', color: isActive ? '#e9d5ff' : 'var(--text-primary)' }}>
                      {node.functionName}({formattedArgs})
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {node.returnValue !== undefined && (
                      <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--accent-emerald)', fontWeight: 500 }}>
                        = {formatRuntimeValue(node.returnValue)}
                      </span>
                    )}
                    <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      Depth {node.depth}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
