/**
 * CodeFlow — Error & Alert Banner Component
 *
 * Surfaces diagnostic notices for syntax errors, unsupported language constructs,
 * runtime exceptions, and resource ceilings.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { AlertOctagon, X } from 'lucide-react';

export const ErrorBanner: React.FC = () => {
  const error = useWorkspaceStore((s) => s.error);
  const status = useWorkspaceStore((s) => s.status);
  const resetExecution = useWorkspaceStore((s) => s.resetExecution);

  if (status !== 'error' || !error) {
    return null;
  }

  return (
    <div
      role="alert"
      style={{
        backgroundColor: '#221416',
        borderBottom: '1px solid rgba(229, 72, 77, 0.45)',
        padding: '8px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        color: 'var(--text-primary)',
        fontSize: '12px',
        userSelect: 'none'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexWrap: 'wrap' }}>
        <AlertOctagon size={15} strokeWidth={1.5} color="var(--accent-rose)" style={{ flexShrink: 0 }} />
        <span className="badge badge-rose">
          {(error.category || 'Runtime error').replace(/_/g, ' ')}
        </span>
        <span style={{ fontWeight: 500, color: '#fca5a5', fontFamily: 'var(--font-mono)' }}>
          {error.name}:
        </span>
        <span style={{ color: 'var(--text-primary)' }}>{error.message}</span>
        {error.location && (
          <span
            className="tabular-nums"
            style={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              color: '#f8898c',
              backgroundColor: 'rgba(229, 72, 77, 0.14)',
              padding: '2px 6px',
              borderRadius: '4px'
            }}
          >
            L{error.location.line}:{error.location.column}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => resetExecution()}
        title="Dismiss error"
        aria-label="Dismiss error"
        className="cf-btn"
        style={{
          background: 'transparent',
          border: 'none',
          color: '#f8898c',
          cursor: 'pointer',
          padding: '4px',
          borderRadius: '6px',
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <X size={15} strokeWidth={1.5} />
      </button>
    </div>
  );
};
