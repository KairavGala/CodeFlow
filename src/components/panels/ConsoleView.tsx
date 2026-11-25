/**
 * CodeFlow — Dedicated Full-Size Console View
 * 
 * Spacious, full-height execution console displaying stdout,
 * runtime error diagnostics, and historical execution outputs with
 * search filtering, step jump links, and copy controls.
 */

import React, { useState, useMemo } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import {
  Terminal,
  Search,
  Copy,
  Check,
  Ban,
  ArrowRight,
  Filter
} from 'lucide-react';

export const ConsoleView: React.FC = () => {
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const currentStep = useWorkspaceStore((s) => s.currentStep);
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const jumpToStep = useWorkspaceStore((s) => s.jumpToStep);
  const isExecuting = useWorkspaceStore((s) => s.isExecuting);
  const error = useWorkspaceStore((s) => s.error);

  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const logs = currentSnapshot?.consoleOutput || [];

  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return logs;
    const q = searchQuery.toLowerCase();
    return logs.filter(
      (l) => l.raw.toLowerCase().includes(q) || String(l.step).includes(q)
    );
  }, [logs, searchQuery]);

  const handleCopy = () => {
    if (logs.length === 0) return;
    const text = logs.map((l) => `[Step ${l.step + 1}] ${l.raw}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        backgroundColor: '#070b12',
        borderRadius: '8px',
        border: '1px solid #1e293b',
        overflow: 'hidden'
      }}
    >
      {/* Console Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 18px',
          borderBottom: '1px solid #1e293b',
          backgroundColor: '#0c1220',
          flexShrink: 0,
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
        {/* Left Title & Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: 'rgba(52, 211, 153, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid rgba(52, 211, 153, 0.3)'
            }}
          >
            <Terminal size={15} color="#34d399" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                Console Output
              </h3>
              <span className="badge badge-emerald" style={{ fontSize: '11px', padding: '2px 8px' }}>
                {logs.length} {logs.length === 1 ? 'log' : 'logs'}
              </span>
            </div>
            <span style={{ fontSize: '11px', color: '#64748b' }}>
              Synchronized up to Step {currentStep + 1} of {totalSteps || 1}
            </span>
          </div>
        </div>

        {/* Right Search & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Search Filter */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#070b14',
              border: '1px solid #1e293b',
              borderRadius: '6px',
              padding: '4px 8px',
              width: '180px'
            }}
          >
            <Search size={13} color="#64748b" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter logs..."
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#e2e8f0',
                fontSize: '11px',
                width: '100%',
                fontFamily: 'inherit'
              }}
            />
          </div>

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            disabled={logs.length === 0}
            title="Copy Console Output"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              backgroundColor: copied ? '#065f46' : '#1e293b',
              color: copied ? '#34d399' : '#cbd5e1',
              border: '1px solid #334155',
              borderRadius: '6px',
              padding: '5px 12px',
              fontSize: '11px',
              fontWeight: 600,
              cursor: logs.length === 0 ? 'not-allowed' : 'pointer'
            }}
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Console Terminal Canvas */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 20px',
          fontFamily: 'var(--font-mono, monospace)',
          fontSize: '13px',
          lineHeight: 1.8,
          backgroundColor: '#050811',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px'
        }}
      >
        {/* Runtime Error Diagnostic Banner if error present */}
        {error && (
          <div
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '6px',
              padding: '10px 14px',
              color: '#f87171',
              fontSize: '12.5px',
              marginBottom: '8px'
            }}
          >
            <span style={{ fontWeight: 700 }}>{error.name}: </span>
            <span>{error.message}</span>
            {error.location && (
              <span style={{ color: '#fca5a5', marginLeft: '6px' }}>
                (line {error.location.line}, col {error.location.column})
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
              color: '#475569',
              gap: '10px',
              padding: '40px 0'
            }}
          >
            <Ban size={28} color="#334155" />
            <div style={{ textAlign: 'center' }}>
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b', fontWeight: 500 }}>
                {searchQuery ? 'No console logs match your search.' : 'No console output at this step.'}
              </p>
              <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#475569' }}>
                {logs.length > 0 && searchQuery
                  ? 'Try clearing the search query.'
                  : 'Execute your program or step forward until a console.log() call is executed.'}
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
                padding: '6px 10px',
                borderRadius: '5px',
                backgroundColor: index % 2 === 0 ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                borderLeft: '2px solid #34d399',
                transition: 'background-color 0.1s ease'
              }}
            >
              {/* Step Link Badge */}
              <button
                onClick={() => jumpToStep(log.step)}
                title={`Jump to execution step ${log.step + 1}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px',
                  backgroundColor: '#1e293b',
                  color: '#94a3b8',
                  border: '1px solid #334155',
                  borderRadius: '4px',
                  padding: '1px 6px',
                  fontSize: '10px',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                  flexShrink: 0,
                  marginTop: '2px'
                }}
              >
                <span>Step {log.step + 1}</span>
                <ArrowRight size={10} />
              </button>

              {/* Log Output Text */}
              <div
                style={{
                  color: '#e2e8f0',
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
