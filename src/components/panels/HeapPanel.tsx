/**
 * CodeFlow — Simulated Heap & Memory Panel Component
 *
 * Visualises dynamic heap objects, arrays, property key-values, array elements,
 * pointer aliasing, and shared reference relationships.
 */

import React, { useState } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { formatRuntimeValue } from '../../utils/formatTelemetry.js';
import { Database, Box, ChevronDown, ChevronRight, Link2 } from 'lucide-react';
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
          <Database size={14} strokeWidth={1.5} color="var(--accent-amber)" />
          <span style={{ color: 'var(--text-primary)' }}>Heap memory</span>
        </div>
        <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          {heapList.length} {heapList.length === 1 ? 'allocation' : 'allocations'}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {heapList.length === 0 ? (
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
            <Database size={20} strokeWidth={1.5} color="var(--text-muted)" />
            <div style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>No heap allocations</div>
            <div>Objects and arrays created during execution appear here</div>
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
                  backgroundColor: 'var(--bg-canvas)',
                  border: `1px solid ${
                    isSelected
                      ? 'rgba(229, 169, 59, 0.55)'
                      : isEventTarget
                      ? 'rgba(56, 189, 248, 0.45)'
                      : 'var(--border-subtle)'
                  }`,
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}
              >
                {/* Header */}
                <button
                  type="button"
                  onClick={() => toggleEntity(entity.id)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    backgroundColor: isSelected
                      ? 'rgba(229, 169, 59, 0.08)'
                      : isEventTarget
                      ? 'rgba(56, 189, 248, 0.08)'
                      : 'var(--bg-panel-header)',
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
                    <Box
                      size={13}
                      strokeWidth={1.5}
                      color={entity.type === 'array' ? 'var(--accent-cyan)' : 'var(--accent-amber)'}
                    />
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 500,
                        fontFamily: 'var(--font-mono)',
                        color: isSelected ? '#f3c669' : 'var(--text-primary)'
                      }}
                    >
                      @{entity.id}
                    </span>
                    <span className={`badge badge-${entity.type === 'array' ? 'cyan' : 'amber'}`}>
                      {entity.type === 'array' ? 'Array' : 'Object'}
                    </span>
                  </div>

                  {aliases.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Link2 size={12} strokeWidth={1.5} color="var(--accent-purple)" />
                      <span className="badge badge-purple">{aliases.join(', ')}</span>
                    </div>
                  )}
                </button>

                {/* Entity Contents */}
                {!isCollapsed && (
                  <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {entity.type === 'array'
                      ? renderArrayElements(entity, currentEvent, setSelectedHeapId)
                      : renderObjectProperties(entity, currentEvent, setSelectedHeapId, aliases.includes('console'))}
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
  setSelectedHeapId: (id: string | null) => void,
  isConsoleObject: boolean
): React.ReactNode {
  const propEntries = Object.entries(entity.properties);
  if (propEntries.length === 0) {
    return (
      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', padding: '4px' }}>
        {isConsoleObject ? 'Built-in runtime console host object' : 'Empty object {}'}
      </span>
    );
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
          padding: '4px 8px',
          backgroundColor: 'var(--bg-panel)',
          borderRadius: '6px',
          border: '1px solid var(--border-subtle)'
        }}
      >
        <span style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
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
          padding: '4px 8px',
          backgroundColor: 'var(--bg-panel)',
          borderRadius: '6px',
          border: '1px solid var(--border-subtle)',
          fontSize: '11.5px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)'
        }}
      >
        <span>length</span>
        <span className="tabular-nums" style={{ color: 'var(--accent-amber)', fontWeight: 500 }}>{length}</span>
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
              padding: '4px 8px',
              backgroundColor: 'var(--bg-panel)',
              borderRadius: '6px',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <span className="tabular-nums" style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              [{idx}]
            </span>
            <div>{renderHeapValue(elem, setSelectedHeapId)}</div>
          </div>
        );
      })}
    </>
  );
}

function renderHeapValue(value: any, setSelectedHeapId: (id: string | null) => void): React.ReactNode {
  if (value === undefined) {
    return <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>undefined</span>;
  }
  if (value === null) {
    return <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>null</span>;
  }
  if (typeof value === 'number') {
    return <span style={{ color: 'var(--accent-amber)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>{value}</span>;
  }
  if (typeof value === 'string') {
    return <span style={{ color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>&quot;{value}&quot;</span>;
  }
  if (typeof value === 'boolean') {
    return <span style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>{String(value)}</span>;
  }

  if (value && typeof value === 'object' && value.__ref) {
    return (
      <button
        type="button"
        onClick={() => setSelectedHeapId(value.__ref)}
        title={`Inspect heap entity @${value.__ref}`}
        className="badge badge-purple cf-btn"
        style={{ cursor: 'pointer' }}
      >
        <Box size={11} strokeWidth={1.5} />
        <span>@{value.__ref}</span>
      </button>
    );
  }

  return (
    <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
      {formatRuntimeValue(value)}
    </span>
  );
}
