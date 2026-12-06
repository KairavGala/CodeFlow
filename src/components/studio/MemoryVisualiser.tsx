/**
 * CodeFlow — Memory & Reference Visualiser (F19, F20, F21)
 *
 * Groups user-created heap objects separately from built-in runtime objects,
 * supports pointer-to-heap cross-highlighting, provides native accessible controls
 * for click-through navigation, scrolls selected heap objects into view,
 * and clarifies Shared aliasing via accessible tooltips.
 */

import React, { useEffect } from 'react';
import { VisualHeapEntity, VisualReferenceConnection, VisualVariable } from '../../visualisation/types.js';
import { formatRuntimeValue } from '../../utils/formatTelemetry.js';
import { Database, Share2, ArrowRight, GitCommitHorizontal, Box } from 'lucide-react';

interface MemoryVisualiserProps {
  heapEntities: Record<string, VisualHeapEntity>;
  references: VisualReferenceConnection[];
  variables: VisualVariable[];
  selectedHeapId: string | null;
  onSelectHeapId: (id: string | null) => void;
  /** Optional map of heap IDs owned by built-in globals omitted from user variables (e.g., console -> heap-1) */
  builtinOwners?: Record<string, string[]>;
}

const SHARED_ALIAS_TOOLTIP =
  'Multiple variables reference this exact heap address. Mutating properties through one alias changes the shared object seen by all aliases.';

export const MemoryVisualiser: React.FC<MemoryVisualiserProps> = ({
  heapEntities,
  references,
  variables,
  selectedHeapId,
  onSelectHeapId,
  builtinOwners = {}
}) => {
  const heapList = Object.values(heapEntities);
  const sharedRefs = references.filter((r) => r.isShared);

  // Ensure selected heap card scrolls reliably into view inside the visualiser
  useEffect(() => {
    if (!selectedHeapId || typeof document === 'undefined') return;
    const raf = window.requestAnimationFrame(() => {
      const target = document.getElementById(`memory-heap-${selectedHeapId}`);
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [selectedHeapId]);

  if (heapList.length === 0 && variables.length === 0) {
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
        <Database size={24} strokeWidth={1.5} color="var(--text-muted)" />
        <div style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Memory heap empty</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Allocate objects or arrays to inspect heap addresses and pointer aliasing
        </div>
      </div>
    );
  }

  const userHeapEntities = heapList.filter(
    (entity) => entity.referencingVariables.length > 0 || (builtinOwners[entity.id]?.length ?? 0) === 0
  );
  const builtinHeapEntities = heapList.filter(
    (entity) => entity.referencingVariables.length === 0 && (builtinOwners[entity.id]?.length ?? 0) > 0
  );

  const renderHeapCard = (entity: VisualHeapEntity) => {
    const isSelected = selectedHeapId === entity.id;
    const isArray = entity.type === 'array';
    const builtinList = builtinOwners[entity.id] || [];
    const isBuiltinConsole = builtinList.includes('console');
    const propEntries = entity.properties ? Object.entries(entity.properties) : [];

    return (
      <div
        key={entity.id}
        id={`memory-heap-${entity.id}`}
        style={{
          backgroundColor: isSelected ? 'rgba(229, 169, 59, 0.08)' : 'var(--bg-canvas)',
          border: `1px solid ${
            isSelected
              ? 'rgba(229, 169, 59, 0.65)'
              : entity.isMutatedAtCurrentStep
              ? 'rgba(76, 195, 138, 0.5)'
              : 'var(--border-subtle)'
          }`,
          borderRadius: '10px',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        {/* Accessible native selection trigger + tags */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
          <button
            type="button"
            onClick={() => onSelectHeapId(isSelected ? null : entity.id)}
            aria-pressed={isSelected}
            aria-label={`Select heap entity @${entity.id} (${entity.type})`}
            title={`Highlight pointers referencing @${entity.id}`}
            className="cf-btn"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'transparent',
              border: 'none',
              padding: '2px 4px',
              borderRadius: '4px',
              cursor: 'pointer',
              textAlign: 'left'
            }}
          >
            <Box size={14} strokeWidth={1.5} color="var(--accent-amber)" />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 500, color: '#f3c669' }}>
              @{entity.id}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {entity.type}
            </span>
          </button>

          {entity.isMutatedAtCurrentStep ? (
            <span className="badge badge-emerald">
              <GitCommitHorizontal size={11} strokeWidth={1.5} />
              <span>Mutated</span>
            </span>
          ) : builtinList.length > 0 && entity.referencingVariables.length === 0 ? (
            <span className="badge badge-neutral" data-testid={`heap-builtin-${entity.id}`}>
              Built-in: {builtinList.join(', ')}
            </span>
          ) : null}
        </div>

        {/* Aliased Referencing Variables or Built-in Ownership */}
        {entity.referencingVariables.length > 0 ? (
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span>Referenced by:</span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                color: isSelected ? '#f3c669' : 'var(--accent-cyan)',
                fontWeight: 500
              }}
            >
              {entity.referencingVariables.join(', ')}
            </span>
          </div>
        ) : builtinList.length > 0 ? (
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
            Global binding: <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{builtinList.join(', ')}</span>
          </div>
        ) : null}

        {/* Properties / Array Elements with nested click-through @heap links */}
        <div
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderRadius: '6px',
            padding: '8px',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            fontSize: '11.5px',
            fontFamily: 'var(--font-mono)'
          }}
        >
          {isArray && entity.elements ? (
            entity.elements.length === 0 ? (
              <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-ui)', fontSize: '11.5px' }}>
                Empty array []
              </span>
            ) : (
              entity.elements.map((elem, idx) => {
                const isMutatedIdx = entity.isMutatedAtCurrentStep && String(entity.mutatedKey) === String(idx);
                const elemRef = elem && typeof elem === 'object' && elem.__ref ? String(elem.__ref) : null;
                return (
                  <div
                    key={`elem-${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: isMutatedIdx ? 'rgba(76, 195, 138, 0.14)' : 'transparent',
                      padding: isMutatedIdx ? '2px 4px' : '0',
                      borderRadius: '4px'
                    }}
                  >
                    <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>[{idx}]</span>
                    {elemRef ? (
                      <button
                        type="button"
                        onClick={() => onSelectHeapId(elemRef)}
                        aria-pressed={selectedHeapId === elemRef}
                        title={`Navigate to @${elemRef}`}
                        className="badge badge-amber cf-btn"
                        style={{ cursor: 'pointer' }}
                      >
                        @{elemRef}
                      </button>
                    ) : (
                      <span style={{ color: isMutatedIdx ? '#6ee7b7' : 'var(--text-primary)', fontWeight: isMutatedIdx ? 500 : 400 }}>
                        {formatRuntimeValue(elem)}
                      </span>
                    )}
                  </div>
                );
              })
            )
          ) : propEntries.length > 0 ? (
            propEntries.map(([propKey, propVal]) => {
              const isMutatedProp = entity.isMutatedAtCurrentStep && entity.mutatedKey === propKey;
              const refHeap = typeof propVal === 'object' && propVal?.__ref ? String(propVal.__ref) : null;

              return (
                <div
                  key={`prop-${propKey}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: isMutatedProp ? 'rgba(76, 195, 138, 0.14)' : 'transparent',
                    padding: isMutatedProp ? '2px 4px' : '0',
                    borderRadius: '4px'
                  }}
                >
                  <span style={{ color: 'var(--accent-cyan)' }}>{propKey}:</span>
                  {refHeap ? (
                    <button
                      type="button"
                      onClick={() => onSelectHeapId(refHeap)}
                      aria-pressed={selectedHeapId === refHeap}
                      title={`Navigate to @${refHeap}`}
                      className="badge badge-amber cf-btn"
                      style={{ cursor: 'pointer' }}
                    >
                      @{refHeap}
                    </button>
                  ) : (
                    <span style={{ color: isMutatedProp ? '#6ee7b7' : 'var(--text-primary)' }}>
                      {formatRuntimeValue(propVal)}
                    </span>
                  )}
                </div>
              );
            })
          ) : (
            <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-ui)', fontSize: '11.5px' }}>
              {isBuiltinConsole
                ? 'Built-in runtime console host object'
                : 'Empty object {}'}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: '16px',
        padding: '16px',
        overflowY: 'auto'
      }}
    >
      {/* 1. Header with Shared Reference Indicator & Tooltip */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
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
            <Database size={15} strokeWidth={1.5} color="var(--accent-amber)" />
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
              Heap memory & references
            </div>
            <div className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {userHeapEntities.length} user · {builtinHeapEntities.length} built-in · {variables.length} user {variables.length === 1 ? 'variable' : 'variables'}
            </div>
          </div>
        </div>

        {sharedRefs.length > 0 && (
          <span className="badge badge-amber" title={SHARED_ALIAS_TOOLTIP} style={{ gap: '6px' }}>
            <Share2 size={11} strokeWidth={1.5} />
            <span>Shared aliasing</span>
          </span>
        )}
      </div>

      {/* 2. Pointer Reference Connections */}
      <div
        style={{
          backgroundColor: 'var(--bg-canvas)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '10px',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Active reference pointers
        </div>

        {references.length === 0 ? (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            User variables currently hold primitive values stored directly in environment frames
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {references.map((ref) => {
              const isSelected = selectedHeapId === ref.toHeapId;
              return (
                <button
                  type="button"
                  key={ref.id}
                  aria-pressed={isSelected}
                  onClick={() => onSelectHeapId(ref.toHeapId)}
                  className="cf-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    backgroundColor: isSelected ? 'rgba(229, 169, 59, 0.14)' : 'var(--bg-panel)',
                    border: `1px solid ${isSelected ? 'rgba(229, 169, 59, 0.65)' : 'var(--border-subtle)'}`,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: isSelected ? '#f3c669' : 'var(--accent-cyan)', fontWeight: 500 }}>
                      {ref.fromVariable}
                    </span>
                    <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      ({ref.fromScopeName})
                    </span>
                    <ArrowRight size={13} strokeWidth={1.5} color="var(--accent-amber)" />
                    <span className="badge badge-amber">
                      @{ref.toHeapId}
                    </span>
                  </div>

                  {ref.isShared && (
                    <span
                      title={SHARED_ALIAS_TOOLTIP}
                      style={{ fontSize: '11px', color: '#f3c669', fontWeight: 500 }}
                    >
                      Shared pointer
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. User-Created Heap Objects */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div className="tabular-nums" style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
          User heap allocations ({userHeapEntities.length})
        </div>

        {userHeapEntities.length === 0 ? (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '6px 2px' }}>
            No user-created heap objects or arrays at this step
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {userHeapEntities.map((entity) => renderHeapCard(entity))}
          </div>
        )}
      </div>

      {/* 4. Built-in Runtime Objects Grouped Separately (F19) */}
      {builtinHeapEntities.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="tabular-nums" style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
            Built-in runtime objects ({builtinHeapEntities.length})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {builtinHeapEntities.map((entity) => renderHeapCard(entity))}
          </div>
        </div>
      )}
    </div>
  );
};
