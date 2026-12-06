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
          <Layers size={14} strokeWidth={1.5} color="var(--accent-cyan)" />
          <span style={{ color: 'var(--text-primary)' }}>Variables & scopes</span>
        </div>
        <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          {envList.length} {envList.length === 1 ? 'scope' : 'scopes'}
        </span>
      </div>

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
            const bindingsEntries = Object.entries(env.bindings);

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
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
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
                  </div>

                  <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    {bindingsEntries.length} {bindingsEntries.length === 1 ? 'binding' : 'bindings'}
                  </span>
                </button>

                {/* Scope Bindings */}
                {!isCollapsed && (
                  <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {bindingsEntries.length === 0 ? (
                      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', padding: '4px' }}>
                        No local bindings in this scope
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
                              padding: '5px 8px',
                              borderRadius: '6px',
                              backgroundColor: 'var(--bg-panel)',
                              border: '1px solid var(--border-subtle)'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--text-muted)',
                                  fontFamily: 'var(--font-mono)',
                                  width: '36px'
                                }}
                              >
                                {binding.kind}
                              </span>
                              <span
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 500,
                                  color: 'var(--text-primary)',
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
      <span className="badge badge-rose">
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
    return (
      <button
        type="button"
        onClick={() => {
          setSelectedHeapId(val.__ref);
          setActiveTabRight('heap');
        }}
        title={`Inspect heap entity @${val.__ref}`}
        className="badge badge-amber cf-btn"
        style={{ cursor: 'pointer' }}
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
