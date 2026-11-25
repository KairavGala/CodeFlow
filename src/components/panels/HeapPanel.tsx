/**
 * CodeFlow — Simulated Heap & Memory Panel Component
 * 
 * Visualizes dynamic heap objects, arrays, property key-values, array elements,
 * pointer aliasing, and shared reference relationships.
 */

import React, { useState } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Database, Box, ChevronDown, ChevronRight, Hash, Link2 } from 'lucide-react';
import { HeapEntitySnapshot } from '../../engine/types/snapshot.js';

export const HeapPanel: React.FC = () => {
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const currentEvent = useWorkspaceStore((s) => s.currentEvent);
  const selectedHeapId = useWorkspaceStore((s) => s.selectedHeapId);
  const setSelectedHeapId = useWorkspaceStore((s) => s.setSelectedHeapId);

  const [collapsedEntities, setCollapsedEntities] = useState<Record<string, boolean>>({});

  const toggleEntity = (id: string) => {
    setCollapsedEntities((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const heapMap = currentSnapshot?.heap || {};
  const heapList = Object.values(heapMap);

  // Compute reference map: which variables point to each heap ID in the active environments
  const referencingVariables: Record<string, string[]> = {};
  if (currentSnapshot?.environments) {
    for (const env of Object.values(currentSnapshot.environments)) {
      for (const [varName, binding] of Object.entries(env.bindings)) {
        if (binding.value && typeof binding.value === 'object' && binding.value.__ref) {
          const heapId = binding.value.__ref;
          if (!referencingVariables[heapId]) {
            referencingVariables[heapId] = [];
          }
          if (!referencingVariables[heapId].includes(varName)) {
            referencingVariables[heapId].push(varName);
          }
        }
      }
    }
  }

  return (
    <div className="panel-container" style={{ flex: 1, height: '100%' }}>
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Database size={14} color="#f59e0b" />
          <span>Heap Memory</span>
        </div>
        <span style={{ fontSize: '10px', color: '#64748b' }}>
          {heapList.length} {heapList.length === 1 ? 'Allocation' : 'Allocations'}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {heapList.length === 0 ? (
          <div
            style={{
              padding: '24px 16px',
              textAlign: 'center',
              color: '#64748b',
              fontSize: '12px'
            }}
          >
            <Database size={24} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
            No heap allocations.<br />
            Objects and arrays allocated with literal syntax will appear here.
          </div>
        ) : (
          heapList.map((entity) => {
            const isCollapsed = collapsedEntities[entity.id];
            const isSelected = selectedHeapId === entity.id;
            const isEventTarget = currentEvent?.heapId === entity.id;
            const aliases = referencingVariables[entity.id] || [];

            return (
              <div
                key={entity.id}
                id={`heap-entity-${entity.id}`}
                style={{
                  backgroundColor: '#0d131f',
                  border: `1px solid ${isSelected ? '#f59e0b' : isEventTarget ? '#38bdf8' : 'var(--border-subtle)'}`,
                  borderRadius: '6px',
                  overflow: 'hidden',
                  transition: 'border-color 0.15s ease'
                }}
              >
                {/* Header */}
                <div
                  onClick={() => toggleEntity(entity.id)}
                  style={{
                    padding: '6px 10px',
                    backgroundColor: isSelected
                      ? 'rgba(245, 158, 11, 0.12)'
                      : isEventTarget
                      ? 'rgba(14, 165, 233, 0.08)'
                      : '#111726',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {isCollapsed ? <ChevronRight size={13} color="#94a3b8" /> : <ChevronDown size={13} color="#94a3b8" />}
                    <Box size={13} color={entity.type === 'array' ? '#38bdf8' : '#f59e0b'} />
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        fontFamily: 'var(--font-mono)',
                        color: isSelected ? '#fbbf24' : '#f8fafc'
                      }}
                    >
                      @{entity.id}
                    </span>
                    <span
                      className={`badge badge-${entity.type === 'array' ? 'cyan' : 'amber'}`}
                      style={{ fontSize: '9px', textTransform: 'uppercase' }}
                    >
                      {entity.type}
                    </span>
                  </div>

                  {/* Shared Reference / Pointer Alias Pill */}
                  {aliases.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Link2 size={11} color="#c084fc" />
                      <span
                        style={{
                          fontSize: '10px',
                          color: '#c084fc',
                          fontFamily: 'var(--font-mono)',
                          backgroundColor: 'rgba(168, 85, 247, 0.12)',
                          padding: '1px 5px',
                          borderRadius: '3px'
                        }}
                      >
                        {aliases.join(', ')}
                      </span>
                    </div>
                  )}
                </div>

                {/* Entity Contents */}
                {!isCollapsed && (
                  <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    {entity.type === 'array' ? (
                      renderArrayElements(entity, currentEvent, setSelectedHeapId)
                    ) : (
                      renderObjectProperties(entity, currentEvent, setSelectedHeapId)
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

function renderObjectProperties(
  entity: HeapEntitySnapshot,
  currentEvent: any,
  setSelectedHeapId: (id: string | null) => void
): React.ReactNode {
  const propEntries = Object.entries(entity.properties);
  if (propEntries.length === 0) {
    return <span style={{ fontSize: '11px', color: '#64748b', fontStyle: 'italic', padding: '4px' }}>Empty object {}</span>;
  }

  return propEntries.map(([key, value]) => {
    const isMutated = currentEvent?.heapId === entity.id && currentEvent?.key === key;

    return (
      <div
        key={key}
        className={isMutated ? 'animate-changed' : ''}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '3px 6px',
          backgroundColor: '#131a29',
          borderRadius: '4px',
          border: '1px solid rgba(255, 255, 255, 0.03)'
        }}
      >
        <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
          {key}:
        </span>
        <div>{renderHeapValue(value, setSelectedHeapId)}</div>
      </div>
    );
  });
}

function renderArrayElements(
  entity: HeapEntitySnapshot,
  currentEvent: any,
  setSelectedHeapId: (id: string | null) => void
): React.ReactNode {
  const elements = entity.elements || [];
  const length = elements.length;

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '3px 6px',
          backgroundColor: '#131a29',
          borderRadius: '4px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          color: '#64748b'
        }}
      >
        <span>length:</span>
        <span style={{ color: '#fbbf24', fontWeight: 600 }}>{length}</span>
      </div>

      {elements.map((elem, idx) => {
        const isMutated = currentEvent?.heapId === entity.id && Number(currentEvent?.key) === idx;

        return (
          <div
            key={idx}
            className={isMutated ? 'animate-changed' : ''}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '3px 6px',
              backgroundColor: '#131a29',
              borderRadius: '4px',
              border: '1px solid rgba(255, 255, 255, 0.03)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
              <Hash size={10} color="#64748b" />
              <span style={{ fontSize: '11px', color: '#64748b', fontFamily: 'var(--font-mono)' }}>[{idx}]:</span>
            </div>
            <div>{renderHeapValue(elem, setSelectedHeapId)}</div>
          </div>
        );
      })}
    </>
  );
}

function renderHeapValue(value: any, setSelectedHeapId: (id: string | null) => void): React.ReactNode {
  if (value === undefined) {
    return <span style={{ color: '#64748b', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>undefined</span>;
  }
  if (value === null) {
    return <span style={{ color: '#64748b', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>null</span>;
  }
  if (typeof value === 'number') {
    return <span style={{ color: '#fbbf24', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>{value}</span>;
  }
  if (typeof value === 'string') {
    return <span style={{ color: '#34d399', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>&quot;{value}&quot;</span>;
  }
  if (typeof value === 'boolean') {
    return <span style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>{String(value)}</span>;
  }

  // Pointer reference
  if (value && typeof value === 'object' && value.__ref) {
    return (
      <button
        onClick={() => setSelectedHeapId(value.__ref)}
        title={`Inspect Heap Entity [${value.__ref}]`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '3px',
          backgroundColor: 'rgba(168, 85, 247, 0.15)',
          color: '#c084fc',
          border: '1px solid rgba(168, 85, 247, 0.35)',
          padding: '1px 5px',
          borderRadius: '3px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          cursor: 'pointer'
        }}
      >
        <Box size={10} />
        <span>@{value.__ref}</span>
      </button>
    );
  }

  return (
    <span style={{ color: '#cbd5e1', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
      {JSON.stringify(value)}
    </span>
  );
}
