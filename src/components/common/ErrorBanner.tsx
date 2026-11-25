/**
 * CodeFlow — Error & Alert Banner Component
 * 
 * Surfaces clean, user-friendly diagnostic notices for syntax errors,
 * unsupported language constructs, runtime exceptions, and resource ceilings.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { AlertTriangle, XCircle, AlertOctagon, X } from 'lucide-react';

export const ErrorBanner: React.FC = () => {
  const error = useWorkspaceStore((s) => s.error);
  const status = useWorkspaceStore((s) => s.status);
  const resetExecution = useWorkspaceStore((s) => s.resetExecution);

  if (status !== 'error' || !error) {
    return null;
  }

  return (
    <div
      style={{
        backgroundColor: '#1a0d14',
        borderBottom: '1px solid #f43f5e',
        padding: '8px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        color: '#f8fafc',
        fontSize: '12px',
        userSelect: 'none'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <AlertOctagon size={16} color="#f43f5e" />
        <span
          className="badge badge-rose"
          style={{ textTransform: 'uppercase', fontSize: '9px' }}
        >
          {error.category || 'RUNTIME_ERROR'}
        </span>
        <span style={{ fontWeight: 600, color: '#fca5a5', fontFamily: 'var(--font-mono)' }}>
          {error.name}:
        </span>
        <span style={{ color: '#f1f5f9' }}>{error.message}</span>
        {error.location && (
          <span
            style={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              color: '#f87171',
              backgroundColor: 'rgba(244, 63, 94, 0.15)',
              padding: '1px 6px',
              borderRadius: '3px'
            }}
          >
            Line {error.location.line}, Column {error.location.column}
          </span>
        )}
      </div>

      <button
        onClick={() => resetExecution()}
        title="Dismiss Error"
        style={{
          background: 'transparent',
          border: 'none',
          color: '#f87171',
          cursor: 'pointer',
          padding: '2px',
          display: 'flex',
          alignItems: 'center'
        }}
      >
        <X size={15} />
      </button>
    </div>
  );
};
