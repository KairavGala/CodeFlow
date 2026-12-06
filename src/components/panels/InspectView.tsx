/**
 * CodeFlow — Dedicated Full-Size Inspect View
 *
 * Spacious, full-height runtime state inspection workspace.
 * Provides generous room for Lexical Scopes & Variables,
 * Call Stack activation frames, and Heap Memory allocations.
 */

import React, { useState } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { ScopePanel } from './ScopePanel.js';
import { CallStackPanel } from './CallStackPanel.js';
import { HeapPanel } from './HeapPanel.js';
import { Layers, Layers2, Database, Columns } from 'lucide-react';

export const InspectView: React.FC = () => {
  const activeTab = useWorkspaceStore((s) => s.activeTabRight);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTabRight);
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);

  const [layoutMode, setLayoutMode] = useState<'columns' | 'tabs'>('columns');

  const scopeCount = Object.keys(currentSnapshot?.environments || {}).length;
  const stackCount = currentSnapshot?.callStack?.length || 0;
  const heapCount = Object.keys(currentSnapshot?.heap || {}).length;

  return (
    <div className="panel-container" style={{ height: '100%', width: '100%' }}>
      {/* Inspector Top Bar */}
      <div
        className="inspect-toolbar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 16px',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-panel-header)',
          flexShrink: 0,
          gap: '8px',
          flexWrap: 'wrap'
        }}
      >
        {/* Tab Buttons */}
        <div
          role="tablist"
          aria-label="Inspect runtime panels"
          style={{ display: 'flex', alignItems: 'center', gap: '4px', overflowX: 'auto', minWidth: 0, flexWrap: 'wrap' }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={layoutMode === 'tabs' && activeTab === 'scopes'}
            onClick={() => {
              setActiveTab('scopes');
              setLayoutMode('tabs');
            }}
            className="cf-btn"
            style={tabBtnStyle(layoutMode === 'tabs' && activeTab === 'scopes')}
          >
            <Layers
              size={14}
              strokeWidth={1.5}
              color={layoutMode === 'tabs' && activeTab === 'scopes' ? 'var(--accent-cyan)' : 'var(--text-muted)'}
            />
            <span>Scopes & variables</span>
            <span className="tabular-nums" style={countTextStyle()}>
              {scopeCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={layoutMode === 'tabs' && activeTab === 'stack'}
            onClick={() => {
              setActiveTab('stack');
              setLayoutMode('tabs');
            }}
            className="cf-btn"
            style={tabBtnStyle(layoutMode === 'tabs' && activeTab === 'stack')}
          >
            <Layers2
              size={14}
              strokeWidth={1.5}
              color={layoutMode === 'tabs' && activeTab === 'stack' ? 'var(--accent-purple)' : 'var(--text-muted)'}
            />
            <span>Call stack</span>
            <span className="tabular-nums" style={countTextStyle()}>
              {stackCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={layoutMode === 'tabs' && activeTab === 'heap'}
            onClick={() => {
              setActiveTab('heap');
              setLayoutMode('tabs');
            }}
            className="cf-btn"
            style={tabBtnStyle(layoutMode === 'tabs' && activeTab === 'heap')}
          >
            <Database
              size={14}
              strokeWidth={1.5}
              color={layoutMode === 'tabs' && activeTab === 'heap' ? 'var(--accent-amber)' : 'var(--text-muted)'}
            />
            <span>Heap memory</span>
            <span className="tabular-nums" style={countTextStyle()}>
              {heapCount}
            </span>
          </button>
        </div>

        {/* Layout Mode Toggle */}
        <button
          type="button"
          aria-pressed={layoutMode === 'columns'}
          onClick={() => setLayoutMode(layoutMode === 'columns' ? 'tabs' : 'columns')}
          title={layoutMode === 'columns' ? 'Switch to single tab view' : 'Switch to 3-column view'}
          className="cf-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            height: '28px',
            backgroundColor: layoutMode === 'columns' ? 'var(--bg-surface-active)' : 'transparent',
            color: layoutMode === 'columns' ? 'var(--text-primary)' : 'var(--text-secondary)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '6px',
            padding: '0 10px',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: layoutMode === 'columns' ? 'var(--highlight-top)' : 'none'
          }}
        >
          <Columns size={13} strokeWidth={1.5} />
          <span>{layoutMode === 'columns' ? 'Multi-column' : 'Single tab'}</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden', backgroundColor: 'var(--bg-canvas)' }}>
        {layoutMode === 'columns' ? (
          <div
            className="inspect-columns"
            style={{
              display: 'flex',
              width: '100%',
              height: '100%',
              gap: '8px',
              padding: '8px',
              overflow: 'hidden'
            }}
          >
            <div style={{ flex: '1 1 38%', minWidth: 0, height: '100%' }}>
              <ScopePanel />
            </div>
            <div style={{ flex: '1 1 27%', minWidth: 0, height: '100%' }}>
              <CallStackPanel />
            </div>
            <div style={{ flex: '1 1 35%', minWidth: 0, height: '100%' }}>
              <HeapPanel />
            </div>
          </div>
        ) : (
          <div style={{ width: '100%', height: '100%', padding: '8px', overflow: 'hidden' }}>
            {activeTab === 'scopes' && <ScopePanel />}
            {activeTab === 'stack' && <CallStackPanel />}
            {activeTab === 'heap' && <HeapPanel />}
          </div>
        )}
      </div>
    </div>
  );
};

function tabBtnStyle(isActive: boolean): React.CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    height: '28px',
    padding: '0 10px',
    borderRadius: '6px',
    backgroundColor: isActive ? 'var(--bg-surface-active)' : 'transparent',
    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
    border: `1px solid ${isActive ? 'var(--border-muted)' : 'transparent'}`,
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: isActive ? 500 : 400,
    whiteSpace: 'nowrap',
    boxShadow: isActive ? 'var(--highlight-top)' : 'none'
  };
}

function countTextStyle(): React.CSSProperties {
  return {
    fontSize: '11px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-muted)'
  };
}
