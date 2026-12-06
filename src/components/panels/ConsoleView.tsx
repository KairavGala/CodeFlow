/**
 * CodeFlow — Dedicated Full-Size Console View
 *
 * Spacious, full-height execution console displaying stdout,
 * runtime error diagnostics, and historical execution outputs with
 * search filtering, timeline step links, and copy controls.
 */

import React, { useState, useMemo } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { Terminal, Search, Copy, Check, Ban, ArrowRight } from 'lucide-react';

export const ConsoleView: React.FC = () => {
  const session = useWorkspaceStore((s) => s.session);
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const currentStep = useWorkspaceStore((s) => s.currentStep);
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const jumpToStep = useWorkspaceStore((s) => s.jumpToStep);
  const error = useWorkspaceStore((s) => s.error);

  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const logs = currentSnapshot?.consoleOutput || [];

  // Map console logs chronologically to recorded console_output timeline indices for accurate jump targets
  const consoleTimelineIndices = useMemo(() => {
    if (!session?.timeline) return [];
    return session.timeline
      .filter((evt) => evt.type === 'console_output')
      .map((evt) => evt.index);
  }, [session]);

  const resolvedLogs = useMemo(() => {
    return logs.map((log, idx) => {
      const timelineStep =
        consoleTimelineIndices[idx] !== undefined
          ? consoleTimelineIndices[idx]
          : Math.min(log.step, Math.max(0, totalSteps - 1));
      return {
        ...log,
        displayStep: timelineStep
      };
    });
  }, [logs, consoleTimelineIndices, totalSteps]);

  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return resolvedLogs;
    const q = searchQuery.toLowerCase();
    return resolvedLogs.filter(
      (l) => l.raw.toLowerCase().includes(q) || String(l.displayStep + 1).includes(q)
    );
  }, [resolvedLogs, searchQuery]);

  const handleCopy = () => {
    if (resolvedLogs.length === 0) return;
    const text = resolvedLogs.map((l) => `[Step ${l.displayStep + 1}] ${l.raw}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="panel-container" style={{ height: '100%', width: '100%' }}>
      {/* Console Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-panel-header)',
          flexShrink: 0,
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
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
            <Terminal size={15} strokeWidth={1.5} color="var(--accent-emerald)" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>
                Console output
              </h3>
              <span className="badge badge-emerald tabular-nums">
                {logs.length} {logs.length === 1 ? 'log' : 'logs'}
              </span>
            </div>
            <span className="tabular-nums" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
              Synchronized up to step {totalSteps > 0 ? currentStep + 1 : 0} of {totalSteps}
            </span>
          </div>
        </div>

        {/* Search & Copy */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            className="cf-search-box"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '0 10px',
              height: '32px',
              width: '188px'
            }}
          >
            <Search size={13} strokeWidth={1.5} color="var(--text-muted)" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter logs"
              aria-label="Filter console logs"
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '12px',
                width: '100%',
                fontFamily: 'inherit'
              }}
            />
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={logs.length === 0}
            title="Copy console output"
            className="cf-btn"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              height: '32px',
              backgroundColor: copied ? 'rgba(76, 195, 138, 0.14)' : 'var(--bg-surface-active)',
              color: copied ? '#6ee7b7' : 'var(--text-primary)',
              border: `1px solid ${copied ? 'rgba(76, 195, 138, 0.4)' : 'var(--border-subtle)'}`,
              borderRadius: '8px',
              padding: '0 12px',
              fontSize: '12px',
              fontWeight: 500,
              cursor: logs.length === 0 ? 'not-allowed' : 'pointer',
              opacity: logs.length === 0 ? 0.5 : 1
            }}
          >
            {copied ? <Check size={13} strokeWidth={1.5} /> : <Copy size={13} strokeWidth={1.5} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Terminal Output */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 20px',
          fontFamily: 'var(--font-mono)',
          fontSize: '13px',
          lineHeight: 1.65,
          backgroundColor: 'var(--bg-canvas)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px'
        }}
      >
        {error && (
          <div
            style={{
              backgroundColor: '#221416',
              border: '1px solid rgba(229, 72, 77, 0.35)',
              borderRadius: '8px',
              padding: '10px 14px',
              color: '#f8898c',
              fontSize: '12.5px',
              marginBottom: '8px'
            }}
          >
            <span style={{ fontWeight: 500 }}>{error.name}: </span>
            <span style={{ color: 'var(--text-primary)' }}>{error.message}</span>
            {error.location && (
              <span style={{ color: '#fca5a5', marginLeft: '8px' }}>
                (L{error.location.line}:{error.location.column})
              </span>
            )}
          </div>
        )}

        {filteredLogs.length === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-ui)',
              gap: '8px',
              padding: '40px 0'
            }}
          >
            <Ban size={24} strokeWidth={1.5} color="var(--text-muted)" />
            <div style={{ textAlign: 'center' }}>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                {searchQuery ? 'No console logs match filter' : 'No console output at this step'}
              </p>
              <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                {logs.length > 0 && searchQuery
                  ? 'Clear the filter to see all recorded logs'
                  : 'Execute code or step to a console.log() statement'}
              </p>
            </div>
          </div>
        ) : (
          filteredLogs.map((log, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: index % 2 === 0 ? 'var(--bg-panel)' : 'transparent',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <button
                type="button"
                onClick={() => jumpToStep(log.displayStep)}
                title={`Jump to step ${log.displayStep + 1}`}
                className="cf-btn tabular-nums"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: 'var(--bg-surface-active)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '6px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  flexShrink: 0,
                  marginTop: '1px'
                }}
              >
                <span>Step {log.displayStep + 1}</span>
                <ArrowRight size={11} strokeWidth={1.5} />
              </button>

              <div
                style={{
                  color: 'var(--text-primary)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  flex: 1
                }}
              >
                {log.raw}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
