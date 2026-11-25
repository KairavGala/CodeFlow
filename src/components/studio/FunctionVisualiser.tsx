/**
 * CodeFlow — Function & Recursion Visualiser (M7)
 * 
 * Visualizes function activation frames, caller-to-callee connections,
 * parameter bindings, return values, and dynamic recursive call trees.
 */

import React from 'react';
import { VisualFunctionFrame, VisualRecursionNode } from '../../visualisation/types.js';
import { Layers, ArrowDown, CornerDownLeft, GitPullRequest, GitMerge } from 'lucide-react';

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
          color: '#64748b',
          fontSize: '12px',
          gap: '8px',
          padding: '24px'
        }}
      >
        <Layers size={28} color="#334155" />
        <div>Top-Level Execution (Global Scope).</div>
        <div style={{ fontSize: '11px', color: '#475569' }}>
          Call a function to observe call stack frames and argument passing.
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
        padding: '12px',
        overflowY: 'auto'
      }}
    >
      {/* 1. Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '6px',
              backgroundColor: '#2e1065',
              border: '1px solid #7c3aed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Layers size={13} color="#c084fc" />
          </div>
          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#f1f5f9' }}>
              {isRecursive ? 'Recursion & Call Stack' : 'Function Execution Stack'}
            </div>
            <div style={{ fontSize: '10.5px', color: '#64748b' }}>
              {callStack.length} Frame(s) Active · {activeFunction?.functionName || 'global'}()
            </div>
          </div>
        </div>

        {isRecursive && (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: '#3b0764',
              color: '#d8b4fe',
              border: '1px solid #9333ea'
            }}
          >
            RECURSIVE
          </span>
        )}
      </div>

      {/* 2. Call Stack Frames with Flow Arrows */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Active Call Frames
        </div>

        {callStack.map((frame, index) => {
          const isTop = index === callStack.length - 1;
          const localsCount = Object.keys(frame.localVariables).length;

          return (
            <React.Fragment key={frame.frameId}>
              <div
                style={{
                  backgroundColor: isTop ? '#120f29' : '#090d16',
                  border: `1px solid ${isTop ? '#8b5cf6' : '#1e293b'}`,
                  borderRadius: '8px',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                      #{frame.depth + 1}
                    </span>
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontSize: '13px',
                        fontWeight: 600,
                        color: isTop ? '#c084fc' : '#cbd5e1'
                      }}
                    >
                      {frame.functionName}()
                    </span>
                  </div>

                  {frame.callSiteLine && (
                    <span style={{ fontSize: '10px', color: '#64748b' }}>
                      called from Line {frame.callSiteLine}
                    </span>
                  )}
                </div>

                {/* Local Variables & Parameters */}
                {localsCount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                      backgroundColor: '#070a12',
                      padding: '6px 8px',
                      borderRadius: '5px',
                      border: '1px solid #161f30'
                    }}
                  >
                    {Object.entries(frame.localVariables).map(([k, v]) => (
                      <div
                        key={k}
                        style={{
                          fontSize: '11px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontFamily: 'monospace'
                        }}
                      >
                        <span style={{ color: '#38bdf8' }}>{k}:</span>
                        <span style={{ color: '#f1f5f9' }}>{JSON.stringify(v)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Return Value Animation */}
                {frame.isReturning && frame.returnValue !== undefined && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '11.5px',
                      color: '#34d399',
                      backgroundColor: '#064e3b',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontWeight: 600
                    }}
                  >
                    <CornerDownLeft size={13} />
                    <span>Returning: {JSON.stringify(frame.returnValue)}</span>
                  </div>
                )}
              </div>

              {index < callStack.length - 1 && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <ArrowDown size={14} color="#6366f1" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* 3. Recursion Tree (if recursive calls recorded) */}
      {isRecursive && recursionTree.length > 0 && (
        <div style={{ marginTop: '8px' }}>
          <div
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: '#94a3b8',
              marginBottom: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <GitMerge size={12} />
            <span>Recursion Call Tree</span>
          </div>

          <div
            style={{
              backgroundColor: '#070b14',
              border: '1px solid #1e293b',
              borderRadius: '8px',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            {recursionTree.map((node) => (
              <button
                key={node.id}
                onClick={() => onJumpToStep?.(node.stepIndex)}
                title="Click to jump to this recursive call"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 8px',
                  marginLeft: `${node.depth * 14}px`,
                  backgroundColor: node.status === 'active' ? '#2e1065' : '#0c1322',
                  border: `1px solid ${node.status === 'active' ? '#a855f7' : '#1e293b'}`,
                  borderRadius: '5px',
                  color: '#cbd5e1',
                  cursor: 'pointer',
                  fontSize: '11px',
                  textAlign: 'left'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <GitPullRequest size={11} color="#a78bfa" />
                  <span style={{ fontFamily: 'monospace', color: '#e9d5ff' }}>
                    {node.functionName}({Object.values(node.args).join(', ')})
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {node.returnValue !== undefined && (
                    <span style={{ fontSize: '10px', color: '#34d399', fontWeight: 600 }}>
                      → {JSON.stringify(node.returnValue)}
                    </span>
                  )}
                  <span style={{ fontSize: '9.5px', color: '#64748b' }}>
                    Depth {node.depth}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
