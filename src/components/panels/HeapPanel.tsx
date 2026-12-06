/**
 * CodeFlow — Simulated Heap & Memory Panel Component (F19, F20, F21)
 *
 * Groups user-created allocations separately from built-in runtime objects,
 * supports pointer-to-heap cross-highlighting and click-through navigation,
 * and scrolls newly selected heap objects reliably into view.
 */

import React, { useEffect, useState } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { formatRuntimeValue, extractBuiltinHeapOwners } from '../../utils/formatTelemetry.js';
import { Database, Box, ChevronDown, ChevronRight, Link2 } from 'lucide-react';
import { HeapEntitySnapshot, ExecutionSnapshot } from '../../engine/types/snapshot.js';

export interface HeapPanelProps {
  hideHeader?: boolean;
  snapshotOverride?: ExecutionSnapshot | null;
  selectedHeapIdOverride?: string | null;
}

export const HeapPanel: React.FC<HeapPanelProps> = ({
  hideHeader = false,
  snapshotOverride,
  selectedHeapIdOverride
}) => {
  const storeSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const currentEvent = useWorkspaceStore((s) => s.currentEvent);
  const storeSelectedHeapId = useWorkspaceStore((s) => s.selectedHeapId);
  const setSelectedHeapId = useWorkspaceStore((s) => s.setSelectedHeapId);

  const currentSnapshot = snapshotOverride !== undefined ? snapshotOverride : storeSnapshot;
  const selectedHeapId =
    selectedHeapIdOverride !== undefined ? selectedHeapIdOverride : storeSelectedHeapId;

  const [collapsedEntities, setCollapsedEntities] = useState<Record<string, boolean>>({});

  // Auto-expand and scroll selected heap entity reliably into view (F20/F21)
  useEffect(() => {
    if (!selectedHeapId || typeof document === 'undefined') return;
    setCollapsedEntities((prev) =>
      prev[selectedHeapId] ? { ...prev, [selectedHeapId]: false } : prev
    );
    const raf = window.requestAnimationFrame(() => {
      const el = document.getElementById(`heap-entity-${selectedHeapId}`);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [selectedHeapId]);

  const toggleEntity = (id: string) => {
    setCollapsedEntities((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const heapMap = currentSnapshot?.heap || {};
  const heapList = Object.values(heapMap);

  const referencingVariables: Record<string, string[]> = {};
  const userVars: Array<{ name: string }> = [];
  if (currentSnapshot?.environments) {
    for (const env of Object.values(currentSnapshot.environments)) {
      for (const [varName, binding] of Object.entries(env.bindings)) {
        if (env.type === 'global' && (varName === 'console' || varName === 'undefined')) {
          continue;
        }
        userVars.push({ name: varName });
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

  const builtinOwners = extractBuiltinHeapOwners(currentSnapshot, userVars);
  const userEntities = heapList.filter((entity) => {
    const userAliases = referencingVariables[entity.id] || [];
    const builtins = builtinOwners[entity.id] || [];
    return userAliases.length > 0 || builtins.length === 0;
  });
  const builtinEntities = heapList.filter((entity) => {
    const userAliases = referencingVariables[entity.id] || [];
    const builtins = builtinOwners[entity.id] || [];
    return userAliases.length === 0 && builtins.length > 0;
  });

  const renderEntityCard = (entity: HeapEntitySnapshot, builtinLabel?: string) => {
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
              ? 'rgba(229, 169, 59, 0.65)'
              : isEventTarget
              ? 'rgba(56, 189, 248, 0.45)'
              : 'var(--border-subtle)'
          }`,
          borderRadius: '8px',
          overflow: 'hidden'
        }}
      >
        {/* Header with separate selection button & expand/collapse button */}
        <div
          style={{
            padding: '6px 10px',
            backgroundColor: isSelected
              ? 'rgba(229, 169, 59, 0.1)'
              : isEventTarget
              ? 'rgba(56, 189, 248, 0.08)'
              : 'var(--bg-panel-header)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flexWrap: 'wrap' }}>
            <button
              type="button"
              aria-expanded={!isCollapsed}
              aria-label={isCollapsed ? `Expand @${entity.id}` : `Collapse @${entity.id}`}
              onClick={() => toggleEntity(entity.id)}
              className="cf-btn"
              style={{
                background: 'transparent',
                border: 'none',
                padding: '2px',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              {isCollapsed ? (
                <ChevronRight size={14} strokeWidth={1.5} />
              ) : (
                <ChevronDown size={14} strokeWidth={1.5} />
              )}
            </button>

            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedHeapId(isSelected ? null : entity.id)}
              title={`Select @${entity.id} to cross-highlight pointers`}
              className="cf-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'transparent',
                border: 'none',
                padding: '2px 4px',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              <Box size={13} strokeWidth={1.5} color="var(--accent-amber)" />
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
              <span className="badge badge-amber">
                {entity.type === 'array' ? 'Array' : 'Object'}
              </span>
            </button>
          </div>

          {aliases.length > 0 ? (
            <div
              title={
                aliases.length > 1
                  ? 'Shared heap allocation referenced by multiple variables'
                  : `Referenced by ${aliases[0]}`
              }
              style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}
            >
              <Link2 size={12} strokeWidth={1.5} color="var(--accent-amber)" />
              <span className="badge badge-amber">{aliases.join(', ')}</span>
            </div>
          ) : builtinLabel ? (
            <span className="badge badge-neutral">Built-in: {builtinLabel}</span>
          ) : null}
        </div>

        {/* Entity Contents */}
        {!isCollapsed && (
          <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {entity.type === 'array'
              ? renderArrayElements(entity, currentEvent, selectedHeapId, setSelectedHeapId)
              : renderObjectProperties(
                  entity,
                  currentEvent,
                  selectedHeapId,
                  setSelectedHeapId,
                  Boolean(builtinLabel?.includes('console'))
                )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="panel-container" style={{ flex: 1, height: '100%' }}>
      {!hideHeader && (
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={14} strokeWidth={1.5} color="var(--accent-amber)" />
            <span style={{ color: 'var(--text-primary)' }}>Heap memory</span>
          </div>
          <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {userEntities.length} user · {builtinEntities.length} built-in
          </span>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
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
          <>
            {userEntities.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-secondary)', paddingLeft: '2px' }}>
                  User-created allocations ({userEntities.length})
                </div>
                {userEntities.map((entity) => renderEntityCard(entity))}
              </div>
            )}

            {builtinEntities.length > 0 && (
              <details
                className="cf-details"
                open={userEntities.length === 0}
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '8px',
                  padding: '6px 8px'
                }}
              >
                <summary
                  className="cf-details-summary"
                  style={{
                    fontSize: '11px',
                    fontWeight: 500,
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    listStyle: 'none'
                  }}
                >
                  <span>Built-in runtime objects ({builtinEntities.length})</span>
                </summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                  {builtinEntities.map((entity) =>
                    renderEntityCard(entity, (builtinOwners[entity.id] || []).join(', '))
                  )}
                </div>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  );
};

function renderObjectProperties(
  entity: HeapEntitySnapshot,
  currentEvent: any,
  selectedHeapId: string | null,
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
        <div>{renderHeapValue(value, selectedHeapId, setSelectedHeapId)}</div>
      </div>
    );
  });
}

function renderArrayElements(
  entity: HeapEntitySnapshot,
  currentEvent: any,
  selectedHeapId: string | null,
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
            <div>{renderHeapValue(elem, selectedHeapId, setSelectedHeapId)}</div>
          </div>
        );
      })}
    </>
  );
}

function renderHeapValue(
  value: any,
  selectedHeapId: string | null,
  setSelectedHeapId: (id: string | null) => void
): React.ReactNode {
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
    const isHighlighted = selectedHeapId === value.__ref;
    return (
      <button
        type="button"
        aria-pressed={isHighlighted}
        onClick={() => setSelectedHeapId(value.__ref)}
        title={`Navigate to heap entity @${value.__ref}`}
        className="badge badge-amber cf-btn"
        style={{
          cursor: 'pointer',
          outline: isHighlighted ? '1px solid #f3c669' : 'none',
          backgroundColor: isHighlighted ? 'rgba(229, 169, 59, 0.24)' : undefined
        }}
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
