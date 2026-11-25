/**
 * CodeFlow — Top Navigation Bar Component
 * 
 * Houses brand identity, example program selector, execution state badges,
 * and quick-action buttons.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { useAiStore } from '../../store/aiStore.js';
import { EXAMPLE_PROGRAMS } from '../../examples/examplePrograms.js';
import {
  Play,
  RotateCcw,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Sparkles
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const isExecuting = useWorkspaceStore((s) => s.isExecuting);
  const status = useWorkspaceStore((s) => s.status);
  const totalSteps = useWorkspaceStore((s) => s.totalSteps);
  const currentStep = useWorkspaceStore((s) => s.currentStep);
  const error = useWorkspaceStore((s) => s.error);
  const runExecution = useWorkspaceStore((s) => s.runExecution);
  const resetExecution = useWorkspaceStore((s) => s.resetExecution);
  const loadExample = useWorkspaceStore((s) => s.loadExample);
  const isAiOpen = useAiStore((s) => s.isOpen);
  const toggleAiPanel = useAiStore((s) => s.togglePanel);

  return (
    <header
      style={{
        height: '48px',
        backgroundColor: '#0a0e17',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        userSelect: 'none',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        gap: '12px'
      }}
    >
      {/* Brand Identity */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
        <div
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '6px',
            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 12px rgba(14, 165, 233, 0.3)'
          }}
        >
          {/* Custom Connected Flow Glyph */}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 12C4 8 7 4 12 4C17 4 20 8 20 12C20 16 17 20 12 20"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="12" cy="12" r="3" fill="#38bdf8" />
            <path d="M12 4L14 8" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 20L10 16" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <span style={{ fontWeight: 700, fontSize: '15px', letterSpacing: '-0.02em', color: '#f1f5f9' }}>
            Code<span style={{ color: '#38bdf8' }}>Flow</span>
          </span>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>
            v0.4.0 • Visual JavaScript Debugger
          </span>
        </div>
      </div>

      {/* Center Example Programs Dropdown */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <BookOpen size={14} color="#94a3b8" />
          <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 500 }}>Examples:</span>
          <select
            onChange={(e) => {
              const selected = EXAMPLE_PROGRAMS.find((p) => p.id === e.target.value);
              if (selected) loadExample(selected.code);
            }}
            defaultValue="pointer-aliasing"
            style={{
              backgroundColor: '#131926',
              border: '1px solid var(--border-subtle)',
              borderRadius: '5px',
              padding: '4px 8px',
              color: '#e2e8f0',
              fontSize: '11px',
              fontFamily: 'inherit',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            {EXAMPLE_PROGRAMS.map((prog) => (
              <option key={prog.id} value={prog.id}>
                {prog.title} ({prog.category})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right Controls & Status Indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
        {/* Status Pill */}
        {isExecuting && (
          <div className="badge badge-cyan" style={{ gap: '6px', padding: '3px 8px' }}>
            <Loader2 size={12} className="animate-spin" />
            <span>Interpreting...</span>
          </div>
        )}

        {!isExecuting && status === 'ready' && (
          <div className="badge badge-emerald" style={{ gap: '6px', padding: '3px 8px' }}>
            <CheckCircle2 size={12} />
            <span>Ready ({totalSteps} steps)</span>
          </div>
        )}

        {!isExecuting && status === 'error' && (
          <div className="badge badge-rose" style={{ gap: '6px', padding: '3px 8px' }}>
            <AlertTriangle size={12} />
            <span>{error?.name || 'Error'}</span>
          </div>
        )}

        {!isExecuting && status === 'idle' && (
          <span style={{ fontSize: '11px', color: '#64748b' }}>Ready to execute</span>
        )}

        {/* Run Button */}
        <button
          onClick={() => runExecution()}
          disabled={isExecuting}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#0284c7',
            color: '#ffffff',
            border: 'none',
            borderRadius: '5px',
            padding: '5px 12px',
            fontWeight: 600,
            fontSize: '12px',
            cursor: isExecuting ? 'not-allowed' : 'pointer',
            transition: 'background-color 0.15s ease',
            opacity: isExecuting ? 0.7 : 1
          }}
          onMouseEnter={(e) => {
            if (!isExecuting) e.currentTarget.style.backgroundColor = '#0369a1';
          }}
          onMouseLeave={(e) => {
            if (!isExecuting) e.currentTarget.style.backgroundColor = '#0284c7';
          }}
        >
          <Play size={13} fill="#ffffff" />
          <span>Execute</span>
        </button>

        {/* Reset Button */}
        <button
          onClick={() => resetExecution()}
          title="Reset Workspace"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            backgroundColor: 'transparent',
            color: '#94a3b8',
            border: '1px solid var(--border-subtle)',
            borderRadius: '5px',
            padding: '5px 10px',
            fontSize: '12px',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#475569';
            e.currentTarget.style.color = '#f1f5f9';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            e.currentTarget.style.color = '#94a3b8';
          }}
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>

        {/* AI Assistant Toggle Button */}
        <button
          onClick={() => toggleAiPanel()}
          title={isAiOpen ? 'Hide AI Assistant' : 'Show AI Assistant'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: isAiOpen ? '#0f1f38' : 'transparent',
            color: isAiOpen ? '#38bdf8' : '#94a3b8',
            border: `1px solid ${isAiOpen ? '#0284c7' : 'var(--border-subtle)'}`,
            borderRadius: '5px',
            padding: '5px 11px',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            if (!isAiOpen) {
              e.currentTarget.style.borderColor = '#0284c7';
              e.currentTarget.style.color = '#38bdf8';
            }
          }}
          onMouseLeave={(e) => {
            if (!isAiOpen) {
              e.currentTarget.style.borderColor = 'var(--border-subtle)';
              e.currentTarget.style.color = '#94a3b8';
            }
          }}
        >
          <Sparkles size={13} color={isAiOpen ? '#38bdf8' : '#94a3b8'} />
          <span>AI Tutor</span>
        </button>
      </div>
    </header>
  );
};
