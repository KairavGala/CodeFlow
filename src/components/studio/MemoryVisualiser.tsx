/**
 * CodeFlow — Memory & Reference Visualiser
 *
 * Visualises simulated heap allocations, pointer references, shared aliases,
 * built-in global bindings (such as console), and property/element mutations.
 */

import React from 'react';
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
      {/* 1. Header with Shared Reference Indicator */}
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
            <Database size={15} strokeWidth={1.5} color="var(--accent-amber)" />
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
              Heap memory & references
            </div>
            <div className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {heapList.length} heap {heapList.length === 1 ? 'entity' : 'entities'} · {variables.length} user {variables.length === 1 ? 'variable' : 'variables'}
            </div>
          </div>
        </div>

        {sharedRefs.length > 0 && (
          <span className="badge badge-amber" style={{ gap: '6px' }}>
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
                  onClick={() => onSelectHeapId(ref.toHeapId)}
                  className="cf-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    backgroundColor: isSelected ? 'rgba(229, 169, 59, 0.1)' : 'var(--bg-panel)',
                    border: `1px solid ${isSelected ? 'rgba(229, 169, 59, 0.5)' : 'var(--border-subtle)'}`,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--accent-cyan)', fontWeight: 500 }}>
                      {ref.fromVariable}
                    </span>
                    <ArrowRight size={13} strokeWidth={1.5} color="var(--accent-amber)" />
                    <span className="badge badge-amber">
                      @{ref.toHeapId}
                    </span>
                  </div>

                  {ref.isShared && (
                    <span style={{ fontSize: '11px', color: '#f3c669', fontWeight: 500 }}>
                      Shared pointer
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Heap Entity Memory Blocks */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div className="tabular-nums" style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Allocated heap entities ({heapList.length})
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
          {heapList.map((entity) => {
            const isSelected = selectedHeapId === entity.id;
            const isArray = entity.type === 'array';
            const builtinList = builtinOwners[entity.id] || [];
            const isBuiltinConsole = builtinList.includes('console');
            const propEntries = entity.properties ? Object.entries(entity.properties) : [];

            return (
              <div
                key={entity.id}
                onClick={() => onSelectHeapId(isSelected ? null : entity.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectHeapId(isSelected ? null : entity.id);
                  }
                }}
                className="cf-btn"
                style={{
                  backgroundColor: isSelected ? 'rgba(229, 169, 59, 0.08)' : 'var(--bg-canvas)',
                  border: `1px solid ${
                    isSelected
                      ? 'rgba(229, 169, 59, 0.55)'
                      : entity.isMutatedAtCurrentStep
                      ? 'rgba(76, 195, 138, 0.5)'
                      : 'var(--border-subtle)'
                  }`,
                  borderRadius: '10px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                {/* Header: ID + Type + Mutation Tag */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Box size={14} strokeWidth={1.5} color="var(--accent-amber)" />
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 500, color: '#f3c669' }}>
                      @{entity.id}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {entity.type}
                    </span>
                  </div>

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
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)', fontWeight: 500 }}>
                      {entity.referencingVariables.join(', ')}
                    </span>
                  </div>
                ) : builtinList.length > 0 ? (
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    Global binding: <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{builtinList.join(', ')}</span>
                  </div>
                ) : null}

                {/* Properties / Array Elements */}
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
                            <span style={{ color: isMutatedIdx ? '#6ee7b7' : 'var(--text-primary)', fontWeight: isMutatedIdx ? 500 : 400 }}>
                              {formatRuntimeValue(elem)}
                            </span>
                          </div>
                        );
                      })
                    )
                  ) : propEntries.length > 0 ? (
                    propEntries.map(([propKey, propVal]) => {
                      const isMutatedProp = entity.isMutatedAtCurrentStep && entity.mutatedKey === propKey;
                      const refHeap = typeof propVal === 'object' && propVal?.__ref ? propVal.__ref : null;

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
                          <span style={{ color: refHeap ? 'var(--accent-amber)' : isMutatedProp ? '#6ee7b7' : 'var(--text-primary)' }}>
                            {refHeap ? `@${refHeap}` : formatRuntimeValue(propVal)}
                          </span>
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
          })}
        </div>
      </div>
    </div>
  );
};
