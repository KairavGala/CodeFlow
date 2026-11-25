/**
 * CodeFlow — Variables & Lexical Scopes Panel
 * 
 * Renders the active scope chain (block, function, closure, global) and all
 * variable bindings, Temporal Dead Zone (TDZ) states, and reference pointers.
 */

import React, { useState } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Layers, ChevronDown, ChevronRight, Box, AlertCircle } from 'lucide-react';
import { BindingSnapshot } from '../../engine/types/snapshot.js';

export const ScopePanel: React.FC = () => {
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const currentEvent = useWorkspaceStore((s) => s.currentEvent);
  const setSelectedHeapId = useWorkspaceStore((s) => s.setSelectedHeapId);
  const setActiveTabRight = useWorkspaceStore((s) => s.setActiveTabRight);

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
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Layers size={14} color="#38bdf8" />
          <span>Variables & Scopes</span>
        </div>
        <span style={{ fontSize: '10px', color: '#64748b' }}>
          {envList.length} {envList.length === 1 ? 'Scope' : 'Scopes'}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {envList.length === 0 ? (
          <div
            style={{
              padding: '24px 16px',
              textAlign: 'center',
              color: '#64748b',
              fontSize: '12px'
            }}
          >
            <AlertCircle size={24} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
            No active execution snapshot.<br />
            Run your code to inspect lexical environments.
          </div>
        ) : (
          envList.map((env) => {
            const isCollapsed = collapsedScopes[env.id];
            const isActive = env.id === activeEnvId;
            const bindingsEntries = Object.entries(env.bindings);

            return (
              <div
                key={env.id}
                style={{
                  backgroundColor: '#0d131f',
                  border: `1px solid ${isActive ? '#0284c7' : 'var(--border-subtle)'}`,
                  borderRadius: '6px',
                  overflow: 'hidden'
                }}
              >
                {/* Scope Header */}
                <div
                  onClick={() => toggleScope(env.id)}
                  style={{
                    padding: '6px 10px',
                    backgroundColor: isActive ? 'rgba(14, 165, 233, 0.1)' : '#111726',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {isCollapsed ? <ChevronRight size={13} color="#94a3b8" /> : <ChevronDown size={13} color="#94a3b8" />}
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: isActive ? '#38bdf8' : '#e2e8f0',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      {env.name}
                    </span>
                    <span
                      className={`badge badge-${getScopeBadge(env.type)}`}
                      style={{ fontSize: '9px', textTransform: 'uppercase' }}
                    >
                      {env.type}
                    </span>
                  </div>

                  <span style={{ fontSize: '10px', color: '#64748b', fontFamily: 'var(--font-mono)' }}>
                    {bindingsEntries.length} {bindingsEntries.length === 1 ? 'binding' : 'bindings'}
                  </span>
                </div>

                {/* Scope Bindings Table */}
                {!isCollapsed && (
                  <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {bindingsEntries.length === 0 ? (
                      <span style={{ fontSize: '11px', color: '#64748b', fontStyle: 'italic', padding: '4px' }}>
                        No local bindings declared in this scope.
                      </span>
                    ) : (
                      bindingsEntries.map(([name, binding]) => {
                        const isChanged =
                          currentEvent?.variable === name &&
                          ['variable_init', 'variable_reassign', 'variable_declare'].includes(currentEvent.type);

                        return (
                          <div
                            key={name}
                            className={isChanged ? 'animate-changed' : ''}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '4px 6px',
                              borderRadius: '4px',
                              backgroundColor: '#131a29',
                              border: '1px solid rgba(255, 255, 255, 0.03)'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span
                                style={{
                                  fontSize: '10px',
                                  color: '#64748b',
                                  fontFamily: 'var(--font-mono)',
                                  width: '32px'
                                }}
                              >
                                {binding.kind}
                              </span>
                              <span
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: '#f8fafc',
                                  fontFamily: 'var(--font-mono)'
                                }}
                              >
                                {name}
                              </span>
                            </div>

                            <div>{renderBindingValue(binding, setSelectedHeapId, setActiveTabRight)}</div>
                          </div>
                        );
                      })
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
  setSelectedHeapId: (id: string | null) => void,
  setActiveTabRight: (tab: 'scopes' | 'stack' | 'heap') => void
): React.ReactNode {
  if (binding.state === 'uninitialized') {
    return (
      <span
        style={{
          fontSize: '10px',
          fontWeight: 600,
          color: '#fb7185',
          backgroundColor: 'rgba(244, 63, 94, 0.12)',
          padding: '1px 5px',
          borderRadius: '3px',
          fontFamily: 'var(--font-mono)'
        }}
      >
        &lt;TDZ / Uninitialized&gt;
      </span>
    );
  }

  const val = binding.value;

  if (val === undefined) {
    return <span style={{ color: '#64748b', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>undefined</span>;
  }
  if (val === null) {
    return <span style={{ color: '#64748b', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>null</span>;
  }
  if (typeof val === 'number') {
    return <span style={{ color: '#fbbf24', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>{val}</span>;
  }
  if (typeof val === 'string') {
    return <span style={{ color: '#34d399', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>&quot;{val}&quot;</span>;
  }
  if (typeof val === 'boolean') {
    return <span style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>{String(val)}</span>;
  }

  // Reference pointer
  if (val && typeof val === 'object' && val.__ref) {
    return (
      <button
        onClick={() => {
          setSelectedHeapId(val.__ref);
          setActiveTabRight('heap');
        }}
        title={`View Heap Object [${val.__ref}]`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '3px',
          backgroundColor: 'rgba(168, 85, 247, 0.15)',
          color: '#c084fc',
          border: '1px solid rgba(168, 85, 247, 0.35)',
          padding: '1px 6px',
          borderRadius: '3px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          cursor: 'pointer'
        }}
      >
        <Box size={10} />
        <span>@{val.__ref}</span>
      </button>
    );
  }

  return (
    <span style={{ color: '#cbd5e1', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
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
      return 'cyan';
  }
}
