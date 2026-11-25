/**
 * CodeFlow — Memory & Reference Visualiser (M7)
 * 
 * Visualizes simulated heap allocations, pointer references, shared aliases,
 * and property/element mutations with clear visual connections.
 */

import React from 'react';
import { VisualHeapEntity, VisualReferenceConnection, VisualVariable } from '../../visualisation/types.js';
import { Database, Share2, ArrowRight, Sparkles, Box } from 'lucide-react';

interface MemoryVisualiserProps {
  heapEntities: Record<string, VisualHeapEntity>;
  references: VisualReferenceConnection[];
  variables: VisualVariable[];
  selectedHeapId: string | null;
  onSelectHeapId: (id: string | null) => void;
}

export const MemoryVisualiser: React.FC<MemoryVisualiserProps> = ({
  heapEntities,
  references,
  variables,
  selectedHeapId,
  onSelectHeapId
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
          color: '#64748b',
          fontSize: '12px',
          gap: '8px',
          padding: '24px'
        }}
      >
        <Database size={28} color="#334155" />
        <div>Memory Heap is Empty.</div>
        <div style={{ fontSize: '11px', color: '#475569' }}>
          Declare objects or arrays to inspect memory allocations and pointer references.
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
      {/* 1. Header with Shared Reference Alert */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '6px',
              backgroundColor: '#2e1c0c',
              border: '1px solid #d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Database size={13} color="#fbbf24" />
          </div>
          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#f1f5f9' }}>
              Heap Memory & References
            </div>
            <div style={{ fontSize: '10.5px', color: '#64748b' }}>
              {heapList.length} Heap Entity(s) · {variables.length} Variables Active
            </div>
          </div>
        </div>

        {sharedRefs.length > 0 && (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: '#451a03',
              color: '#fde68a',
              border: '1px solid #b45309',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <Share2 size={10} />
            <span>SHARED ALIASING</span>
          </span>
        )}
      </div>

      {/* 2. Pointer Reference Connections (Variables -> Heap) */}
      <div
        style={{
          backgroundColor: '#070b14',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Active Reference Pointers (Variable ➔ Heap Entity)
        </div>

        {references.length === 0 ? (
          <div style={{ fontSize: '11px', color: '#64748b' }}>
            Variables are currently holding primitive values (stored directly in environment frames).
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {references.map((ref) => (
              <div
                key={ref.id}
                onClick={() => onSelectHeapId(ref.toHeapId)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  backgroundColor: selectedHeapId === ref.toHeapId ? '#291d0e' : '#0c1322',
                  border: `1px solid ${selectedHeapId === ref.toHeapId ? '#f59e0b' : '#1e293b'}`,
                  borderRadius: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#38bdf8', fontWeight: 600 }}>
                    {ref.fromVariable}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', color: '#64748b' }}>
                    <span style={{ fontSize: '11px' }}>─────</span>
                    <ArrowRight size={12} color="#fbbf24" />
                  </div>
                  <span
                    style={{
                      fontFamily: 'monospace',
                      fontSize: '11.5px',
                      color: '#fbbf24',
                      fontWeight: 600,
                      backgroundColor: '#271b0b',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      border: '1px solid #78350f'
                    }}
                  >
                    @{ref.toHeapId}
                  </span>
                </div>

                {ref.isShared && (
                  <span
                    style={{
                      fontSize: '9.5px',
                      backgroundColor: '#78350f',
                      color: '#fef3c7',
                      padding: '1px 5px',
                      borderRadius: '3px',
                      fontWeight: 600
                    }}
                  >
                    Shared Pointer
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Heap Entity Memory Blocks */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Allocated Heap Entities ({heapList.length})
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
          {heapList.map((entity) => {
            const isSelected = selectedHeapId === entity.id;
            const isArray = entity.type === 'array';

            return (
              <div
                key={entity.id}
                onClick={() => onSelectHeapId(isSelected ? null : entity.id)}
                style={{
                  backgroundColor: isSelected ? '#1f160b' : '#090e1a',
                  border: `1px solid ${isSelected ? '#f59e0b' : entity.isMutatedAtCurrentStep ? '#10b981' : '#1e293b'}`,
                  borderRadius: '8px',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                {/* Header: ID + Type + Referencing Vars */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Box size={13} color="#f59e0b" />
                    <span style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 700, color: '#fef08a' }}>
                      @{entity.id}
                    </span>
                    <span style={{ fontSize: '10px', color: '#64748b' }}>
                      [{entity.type}]
                    </span>
                  </div>

                  {entity.isMutatedAtCurrentStep && (
                    <span
                      style={{
                        fontSize: '9px',
                        backgroundColor: '#064e3b',
                        color: '#34d399',
                        padding: '1px 5px',
                        borderRadius: '3px',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      <Sparkles size={8} /> MUTATED
                    </span>
                  )}
                </div>

                {/* Aliased Referencing Variables */}
                {entity.referencingVariables.length > 0 && (
                  <div style={{ fontSize: '10.5px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span>Referenced by:</span>
                    <span style={{ fontFamily: 'monospace', color: '#38bdf8', fontWeight: 600 }}>
                      {entity.referencingVariables.join(', ')}
                    </span>
                  </div>
                )}

                {/* Properties / Array Elements */}
                <div
                  style={{
                    backgroundColor: '#050811',
                    borderRadius: '5px',
                    padding: '6px 8px',
                    border: '1px solid #161f30',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    fontSize: '11px',
                    fontFamily: 'monospace'
                  }}
                >
                  {isArray && entity.elements ? (
                    entity.elements.map((elem, idx) => {
                      const isMutatedIdx = entity.isMutatedAtCurrentStep && String(entity.mutatedKey) === String(idx);
                      return (
                        <div
                          key={`elem-${idx}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: isMutatedIdx ? '#064e3b' : 'transparent',
                            padding: isMutatedIdx ? '1px 4px' : '0',
                            borderRadius: '3px'
                          }}
                        >
                          <span style={{ color: '#64748b' }}>[{idx}]:</span>
                          <span style={{ color: isMutatedIdx ? '#34d399' : '#f1f5f9', fontWeight: isMutatedIdx ? 700 : 400 }}>
                            {JSON.stringify(elem)}
                          </span>
                        </div>
                      );
                    })
                  ) : entity.properties ? (
                    Object.entries(entity.properties).map(([propKey, propVal]) => {
                      const isMutatedProp = entity.isMutatedAtCurrentStep && entity.mutatedKey === propKey;
                      const refHeap = typeof propVal === 'object' && propVal?.__ref ? propVal.__ref : null;

                      return (
                        <div
                          key={`prop-${propKey}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: isMutatedProp ? '#064e3b' : 'transparent',
                            padding: isMutatedProp ? '1px 4px' : '0',
                            borderRadius: '3px'
                          }}
                        >
                          <span style={{ color: '#38bdf8' }}>{propKey}:</span>
                          <span style={{ color: refHeap ? '#fbbf24' : isMutatedProp ? '#34d399' : '#f1f5f9' }}>
                            {refHeap ? `@${refHeap}` : JSON.stringify(propVal)}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <span style={{ color: '#64748b' }}>(empty)</span>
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
