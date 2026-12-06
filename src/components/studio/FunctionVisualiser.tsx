/**
 * CodeFlow — Function & Recursion Visualiser
 *
 * Visualises function activation frames, caller-to-callee links,
 * parameter bindings, return values, and recursive call trees.
 */

import React from 'react';
import { VisualFunctionFrame, VisualRecursionNode } from '../../visualisation/types.js';
import { formatRuntimeValue } from '../../utils/formatTelemetry.js';
import { Layers, ArrowUp, CornerDownLeft, GitPullRequest, GitMerge, MousePointerClick } from 'lucide-react';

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

      {/* 2. Call Stack Frames (active top-first, interactive click-to-jump F2, F17) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
            Active call frames (top first)
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Select a frame to jump to its call step
          </span>
        </div>

        {[...callStack].reverse().map((frame, index, reversedFrames) => {
          const isTop = frame.isCurrent || index === 0;
          const localsCount = Object.keys(frame.localVariables).length;
          const hasArgsList = Array.isArray(frame.argumentsList);
          const argsDisplay = hasArgsList
            ? frame.argumentsList!.map((a) => formatRuntimeValue(a)).join(', ')
            : null;
          const canJump = frame.stepIndex !== undefined && Boolean(onJumpToStep);

          return (
            <React.Fragment key={frame.frameId}>
              <button
                type="button"
                onClick={() => {
                  if (frame.stepIndex !== undefined) {
                    onJumpToStep?.(frame.stepIndex);
                  }
                }}
                disabled={!canJump}
                aria-current={isTop ? 'step' : undefined}
                title={
                  canJump
                    ? `Jump to ${frame.functionName}() invocation at Step ${frame.stepIndex! + 1}`
                    : `${frame.functionName}() stack frame (call step unavailable)`
                }
                className="cf-btn"
                style={{
                  width: '100%',
                  textAlign: 'left',
                  backgroundColor: isTop ? 'rgba(167, 139, 250, 0.08)' : 'var(--bg-canvas)',
                  border: `1px solid ${isTop ? 'rgba(167, 139, 250, 0.45)' : 'var(--border-subtle)'}`,
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  cursor: canJump ? 'pointer' : 'default'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexWrap: 'wrap' }}>
                    <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      #{frame.depth + 1}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                        fontWeight: 500,
                        color: isTop ? '#d8b4fe' : 'var(--text-secondary)'
                      }}
                    >
                      {frame.functionName}({argsDisplay !== null ? argsDisplay : ''})
                    </span>
                    {isTop ? (
                      <span className="badge badge-purple">Active</span>
                    ) : (
                      <span className="badge badge-neutral">Waiting caller</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    {frame.callSiteLine && (
                      <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        Called L{frame.callSiteLine}
                      </span>
                    )}
                    {canJump && (
                      <MousePointerClick size={12} strokeWidth={1.5} color="var(--text-muted)" aria-hidden="true" />
                    )}
                  </div>
                </div>

                {hasArgsList && frame.argumentsList!.length > 0 && (
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    Args: ({argsDisplay})
                  </div>
                )}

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
              </button>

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
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <GitMerge size={13} strokeWidth={1.5} />
              <span className="tabular-nums">Recursion call tree ({recursionTree.length})</span>
            </span>
            {recursionTree.length > 5 && (
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>
                Scrollable tree (visual indent capped at depth 6)
              </span>
            )}
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '10px',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              maxHeight: '220px',
              overflowY: 'auto',
              overflowX: 'auto'
            }}
          >
            {recursionTree.map((node) => {
              const isActive = node.status === 'active';
              const hasArgs = Array.isArray(node.args)
                ? node.args.length > 0
                : Boolean(node.args && Object.keys(node.args).length > 0);
              const formattedArgs = Array.isArray(node.args)
                ? node.args.map((a) => formatRuntimeValue(a)).join(', ')
                : hasArgs
                ? Object.values(node.args || {}).map((a) => formatRuntimeValue(a)).join(', ')
                : '';
              const clampedIndentPx = Math.min(node.depth, 6) * 14;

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
                    gap: '8px',
                    padding: '6px 10px',
                    marginLeft: `${clampedIndentPx}px`,
                    minWidth: 0,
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
