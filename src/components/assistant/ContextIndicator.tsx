/**
 * CodeFlow — AI Context Telemetry Indicator
 *
 * Displays the current step, line coordinate, and active execution event
 * that grounds the tutor's explanations.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { formatTelemetryText, formatStepCoord } from '../../utils/formatTelemetry.js';
import { CheckCircle2 } from 'lucide-react';

export const ContextIndicator: React.FC = () => {
  const currentStep = useWorkspaceStore((s) => s.currentStep);
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const activeLine = useWorkspaceStore((s) => s.activeLine);
  const currentEvent = useWorkspaceStore((s) => s.currentEvent);
  const error = useWorkspaceStore((s) => s.error);

  const hasExecuted = totalSteps > 0;
  const formattedDesc = formatTelemetryText(currentEvent?.description);

  return (
    <div
      style={{
        height: '32px',
        padding: '0 12px',
        backgroundColor: 'var(--bg-subtle)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        fontSize: '11.5px',
        color: 'var(--text-secondary)',
        flexShrink: 0
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
        <span
          aria-hidden="true"
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            flexShrink: 0,
            backgroundColor: error
              ? 'var(--accent-rose)'
              : hasExecuted
              ? 'var(--accent-emerald)'
              : 'var(--text-muted)'
          }}
        />

        <span className="coord-chip" style={{ flexShrink: 0, padding: '1px 6px' }}>
          {hasExecuted ? formatStepCoord(activeLine, currentStep, totalSteps) : 'No trace'}
        </span>

        {formattedDesc && (
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              minWidth: 0
            }}
            title={formattedDesc}
          >
            {formattedDesc}
          </span>
        )}

        {error && !formattedDesc && (
          <span
            style={{
              color: 'var(--accent-rose)',
              fontWeight: 500,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {error.name}: {error.message}
          </span>
        )}
      </div>

      <div
        title="Telemetry synchronized with execution step"
        style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}
      >
        <CheckCircle2 size={12} strokeWidth={1.75} color="var(--accent-emerald)" />
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500, whiteSpace: 'nowrap' }}>
          Synced
        </span>
      </div>
    </div>
  );
};
