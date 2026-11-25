/**
 * CodeFlow — AI Context Telemetry Indicator
 * 
 * Displays the current step, line number, and active execution event
 * that grounds the AI assistant's explanations.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Activity, AlertCircle, CheckCircle2 } from 'lucide-react';

export const ContextIndicator: React.FC = () => {
  const currentStep = useWorkspaceStore((s) => s.currentStep);
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const activeLine = useWorkspaceStore((s) => s.activeLine);
  const currentEvent = useWorkspaceStore((s) => s.currentEvent);
  const error = useWorkspaceStore((s) => s.error);

  const hasExecuted = totalSteps > 0;

  return (
    <div
      style={{
        padding: '6px 12px',
        backgroundColor: '#0c111d',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '11px',
        color: '#94a3b8'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
        {/* Pulse Dot */}
        <div
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: error ? '#f43f5e' : hasExecuted ? '#10b981' : '#64748b',
            boxShadow: hasExecuted ? (error ? '0 0 6px #f43f5e' : '0 0 6px #10b981') : 'none'
          }}
        />

        {/* Step & Line Info */}
        <span style={{ fontWeight: 600, color: '#e2e8f0' }}>
          {hasExecuted ? `Step ${currentStep + 1}/${totalSteps}` : 'No execution'}
        </span>

        {activeLine && (
          <span
            style={{
              padding: '1px 5px',
              backgroundColor: '#1e293b',
              borderRadius: '3px',
              color: '#38bdf8',
              fontFamily: 'monospace',
              fontSize: '10px'
            }}
          >
            Line {activeLine}
          </span>
        )}

        {/* Current Event Description Snippet */}
        {currentEvent && (
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              color: '#64748b',
              maxWidth: '220px'
            }}
            title={currentEvent.description}
          >
            {currentEvent.description}
          </span>
        )}

        {error && !currentEvent && (
          <span style={{ color: '#f43f5e', fontWeight: 500 }}>
            {error.name}: {error.message}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
        <CheckCircle2 size={11} color="#10b981" />
        <span style={{ fontSize: '10px', color: '#10b981', fontWeight: 500 }}>
          Telemetry Synced
        </span>
      </div>
    </div>
  );
};
