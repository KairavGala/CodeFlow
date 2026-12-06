/**
 * CodeFlow — Variables & Lexical Scopes Panel (F19, F20, F21)
 *
 * Renders the active scope chain with lexical parent context, filters
 * synthetic built-in `undefined`, groups runtime built-ins separately,
 * explains Temporal Dead Zone states, and cross-highlights heap pointers.
 */

import React, { useState } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Layers, ChevronDown, ChevronRight, Box, AlertCircle } from 'lucide-react';
import { BindingSnapshot, ExecutionSnapshot } from '../../engine/types/snapshot.js';

export interface ScopePanelProps {
  hideHeader?: boolean;
  snapshotOverride?: ExecutionSnapshot | null;
  selectedHeapIdOverride?: string | null;
}

const BUILTIN_GLOBAL_NAMES = new Set(['undefined', 'console']);

export const ScopePanel: React.FC<ScopePanelProps> = ({
  hideHeader = false,
  snapshotOverride,
  selectedHeapIdOverride
}) => {
  const storeSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const currentEvent = useWorkspaceStore((s) => s.currentEvent);
  const storeSelectedHeapId = useWorkspaceStore((s) => s.selectedHeapId);
  const setSelectedHeapId = useWorkspaceStore((s) => s.setSelectedHeapId);
  const setActiveTabRight = useWorkspaceStore((s) => s.setActiveTabRight);

  const currentSnapshot = snapshotOverride !== undefined ? snapshotOverride : storeSnapshot;
  const selectedHeapId =
    selectedHeapIdOverride !== undefined ? selectedHeapIdOverride : storeSelectedHeapId;

  const [collapsedScopes, setCollapsedScopes] = useState<Record<string, boolean>>({});

  const toggleScope = (scopeId: string) => {
    setCollapsedScopes((prev) => ({
      ...prev,
      [scopeId]: !prev[scopeId]
    }));
  };

  const environments = currentSnapshot?.environments || {};
  const activeEnvId = currentSnapshot?.activeEnvironmentId;
  const envList = Object.values(environments);

  return (
    <div className="panel-container" style={{ flex: 1, height: '100%' }}>
      {!hideHeader && (
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={14} strokeWidth={1.5} color="var(--accent-cyan)" />
            <span style={{ color: 'var(--text-primary)' }}>Variables & scopes</span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {envList.length} {envList.length === 1 ? 'scope' : 'scopes'}
          </span>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {envList.length === 0 ? (
          <div
            style={{
              padding: '32px 16px',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: '12px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <AlertCircle size={20} strokeWidth={1.5} color="var(--text-muted)" />
            <div style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>No active execution snapshot</div>
            <div>Run code to inspect lexical scopes</div>
          </div>
        ) : (
          envList.map((env) => {
            const isCollapsed = collapsedScopes[env.id];
            const isActive = env.id === activeEnvId;
            const parentEnv = env.parentId ? environments[env.parentId] : null;

            const allEntries = Object.entries(env.bindings);
            const userBindings = allEntries.filter(([name]) =>
              env.type === 'global' ? !BUILTIN_GLOBAL_NAMES.has(name) : true
            );
            const builtinBindings = allEntries.filter(
              ([name]) => env.type === 'global' && name === 'console'
            );

            return (
              <div
                key={env.id}
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: `1px solid ${isActive ? 'rgba(56, 189, 248, 0.45)' : 'var(--border-subtle)'}`,
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}
              >
                {/* Scope Header */}
                <button
                  type="button"
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleScope(env.id)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    backgroundColor: isActive ? 'rgba(56, 189, 248, 0.08)' : 'var(--bg-panel-header)',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flexWrap: 'wrap' }}>
                    {isCollapsed ? (
                      <ChevronRight size={14} strokeWidth={1.5} color="var(--text-muted)" />
                    ) : (
                      <ChevronDown size={14} strokeWidth={1.5} color="var(--text-muted)" />
                    )}
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 500,
                        color: isActive ? 'var(--accent-cyan)' : 'var(--text-primary)',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      {env.name}
                    </span>
                    <span className={`badge badge-${getScopeBadge(env.type)}`}>
                      {formatScopeType(env.type)}
                    </span>
                    {parentEnv && (
                      <span
                        title={`Lexical parent scope: ${parentEnv.name}`}
                        style={{
                          fontSize: '11px',
                          color: 'var(--text-muted)',
                          fontFamily: 'var(--font-mono)'
                        }}
                      >
                        ← {parentEnv.name}
                      </span>
                    )}
                  </div>

                  <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>
                    {userBindings.length} {userBindings.length === 1 ? 'var' : 'vars'}
                  </span>
                </button>

                {/* User Bindings */}
                {!isCollapsed && (
                  <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {userBindings.length === 0 ? (
                      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', padding: '4px' }}>
                        No user variables declared in this scope
                      </span>
                    ) : (
                      userBindings.map(([name, binding]) => {
                        const isChanged =
                          currentEvent?.variable === name &&
                          ['variable_init', 'variable_reassign', 'variable_declare'].includes(currentEvent.type);
                        const pointedHeapId =
                          binding.value && typeof binding.value === 'object' && binding.value.__ref
                            ? String(binding.value.__ref)
                            : null;
                        const isHeapHighlighted = Boolean(selectedHeapId && pointedHeapId === selectedHeapId);

                        return (
                          <div
                            key={name}
                            className={isChanged ? 'animate-changed' : ''}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              padding: '5px 8px',
                              borderRadius: '6px',
                              backgroundColor: isHeapHighlighted ? 'rgba(229, 169, 59, 0.1)' : 'var(--bg-panel)',
                              border: `1px solid ${
                                isHeapHighlighted ? 'rgba(229, 169, 59, 0.5)' : 'var(--border-subtle)'
                              }`
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                              <span
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--text-muted)',
                                  fontFamily: 'var(--font-mono)',
                                  width: '36px',
                                  flexShrink: 0
                                }}
                              >
                                {binding.kind}
                              </span>
                              <span
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 500,
                                  color: isHeapHighlighted ? '#f3c669' : 'var(--text-primary)',
                                  fontFamily: 'var(--font-mono)',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {name}
                              </span>
                            </div>

                            <div>
                              {renderBindingValue(
                                binding,
                                selectedHeapId,
                                setSelectedHeapId,
                                setActiveTabRight
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}

                    {/* Built-in globals grouped separately without `undefined` noise */}
                    {builtinBindings.length > 0 && (
                      <details
                        className="cf-details"
                        style={{
                          marginTop: '4px',
                          backgroundColor: 'var(--bg-panel)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '6px',
                          padding: '4px 8px'
                        }}
                      >
                        <summary
                          className="cf-details-summary"
                          style={{
                            fontSize: '11px',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            listStyle: 'none'
                          }}
                        >
                          <span>Built-in globals ({builtinBindings.length})</span>
                        </summary>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
                          {builtinBindings.map(([name, binding]) => (
                            <div
                              key={`builtin-${name}`}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                fontSize: '11.5px',
                                fontFamily: 'var(--font-mono)'
                              }}
                            >
                              <span style={{ color: 'var(--text-secondary)' }}>{name}</span>
                              {renderBindingValue(
                                binding,
                                selectedHeapId,
                                setSelectedHeapId,
                                setActiveTabRight
                              )}
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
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

function renderBindingValue(
  binding: BindingSnapshot,
  selectedHeapId: string | null,
  setSelectedHeapId: (id: string | null) => void,
  setActiveTabRight: (tab: 'scopes' | 'stack' | 'heap') => void
): React.ReactNode {
  if (binding.state === 'uninitialized') {
    return (
      <span
        className="badge badge-rose"
        title="Temporal Dead Zone (TDZ): declared with let/const and cannot be read before initialization executes."
      >
        TDZ / Uninitialized
      </span>
    );
  }

  const val = binding.value;

  if (val === undefined) {
    return <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>undefined</span>;
  }
  if (val === null) {
    return <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>null</span>;
  }
  if (typeof val === 'number') {
    return <span style={{ color: 'var(--accent-amber)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>{val}</span>;
  }
  if (typeof val === 'string') {
    return <span style={{ color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>&quot;{val}&quot;</span>;
  }
  if (typeof val === 'boolean') {
    return <span style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>{String(val)}</span>;
  }

  if (val && typeof val === 'object' && val.__ref) {
    const isHighlighted = selectedHeapId === val.__ref;
    return (
      <button
        type="button"
        aria-pressed={isHighlighted}
        onClick={() => {
          setSelectedHeapId(val.__ref);
          setActiveTabRight('heap');
        }}
        title={`Jump to heap object @${val.__ref}`}
        className="badge badge-amber cf-btn"
        style={{
          cursor: 'pointer',
          outline: isHighlighted ? '1px solid #f3c669' : 'none',
          backgroundColor: isHighlighted ? 'rgba(229, 169, 59, 0.24)' : undefined
        }}
      >
        <Box size={11} strokeWidth={1.5} />
        <span>@{val.__ref}</span>
      </button>
    );
  }

  return (
    <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
      {JSON.stringify(val)}
    </span>
  );
}

function getScopeBadge(type: string): string {
  switch (type) {
    case 'global':
      return 'cyan';
    case 'function':
      return 'purple';
    case 'block':
      return 'amber';
    default:
      return 'neutral';
  }
}

function formatScopeType(type: string): string {
  return type ? type.charAt(0).toUpperCase() + type.slice(1) : 'Scope';
}
