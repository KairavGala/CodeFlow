/**
 * CodeFlow — Error & Alert Banner Component
 *
 * Surfaces diagnostic notices for syntax errors, unsupported language constructs,
 * runtime exceptions, and resource ceilings.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { AlertOctagon, X } from 'lucide-react';

export interface ErrorBannerProps {
  errorOverride?: ReturnType<typeof useWorkspaceStore.getState>['error'];
  statusOverride?: ReturnType<typeof useWorkspaceStore.getState>['status'];
  isDismissedOverride?: boolean;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  errorOverride,
  statusOverride,
  isDismissedOverride
}) => {
  const storeError = useWorkspaceStore((s) => s.error);
  const storeStatus = useWorkspaceStore((s) => s.status);
  const storeDismissed = useWorkspaceStore((s) => s.isErrorBannerDismissed);
  const dismissErrorBanner = useWorkspaceStore((s) => s.dismissErrorBanner);
  const session = useWorkspaceStore((s) => s.session);
  const jumpToStep = useWorkspaceStore((s) => s.jumpToStep);

  const error = errorOverride !== undefined ? errorOverride : storeError;
  const status = statusOverride !== undefined ? statusOverride : storeStatus;
  const isErrorBannerDismissed =
    isDismissedOverride !== undefined ? isDismissedOverride : storeDismissed;

  if (status !== 'error' || !error || isErrorBannerDismissed) {
    return null;
  }

  const handleJumpToError = () => {
    if (!session || session.totalSteps === 0) return;
    const timeline = session.timeline || [];
    let targetStep = -1;

    for (let i = timeline.length - 1; i >= 0; i--) {
      const evt = timeline[i];
      if (evt.type === 'runtime_error') {
        targetStep = i;
        break;
      }
      if (targetStep === -1 && error.location && evt.location?.line === error.location.line) {
        targetStep = i;
      }
    }

    jumpToStep(targetStep >= 0 ? targetStep : session.totalSteps - 1);
  };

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
        userSelect: 'text'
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
          <button
            type="button"
            onClick={handleJumpToError}
            title={`Jump to error at line ${error.location.line}, column ${error.location.column}`}
            aria-label={`Jump to error location line ${error.location.line} column ${error.location.column}`}
            className="tabular-nums cf-btn"
            style={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              color: '#f8898c',
              backgroundColor: 'rgba(229, 72, 77, 0.14)',
              border: '1px solid rgba(229, 72, 77, 0.28)',
              padding: '2px 6px',
              borderRadius: '4px',
              cursor: session && session.totalSteps > 0 ? 'pointer' : 'default'
            }}
          >
            L{error.location.line}:{error.location.column}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => dismissErrorBanner()}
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
