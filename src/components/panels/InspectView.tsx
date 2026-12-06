/**
 * CodeFlow — Dedicated Full-Size Inspect View (F21)
 *
 * Spacious, full-height runtime state inspection workspace supporting both
 * 3-column simultaneous inspection and single-tab focus without duplicate headers.
 */

import React, { useRef, useState } from 'react';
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
  const scopesColRef = useRef<HTMLDivElement>(null);
  const stackColRef = useRef<HTMLDivElement>(null);
  const heapColRef = useRef<HTMLDivElement>(null);

  const scopeCount = Object.keys(currentSnapshot?.environments || {}).length;
  const stackCount = currentSnapshot?.callStack?.length || 0;
  const heapCount = Object.keys(currentSnapshot?.heap || {}).length;

  const handleSelectColumnOrTab = (tab: 'scopes' | 'stack' | 'heap') => {
    setActiveTab(tab);
    if (layoutMode === 'columns') {
      const targetRef =
        tab === 'scopes' ? scopesColRef.current : tab === 'stack' ? stackColRef.current : heapColRef.current;
      targetRef?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  };

  return (
    <div className="panel-container" style={{ height: '100%', width: '100%' }}>
      {/* Unified Inspector Top Bar */}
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
        {/* Tab / Column Navigation Buttons */}
        <div
          role="tablist"
          aria-label="Inspect runtime panels"
          style={{ display: 'flex', alignItems: 'center', gap: '4px', overflowX: 'auto', minWidth: 0, flexWrap: 'wrap' }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'scopes'}
            onClick={() => handleSelectColumnOrTab('scopes')}
            title={layoutMode === 'columns' ? 'Focus Variables & Scopes column' : 'Show Scopes & Variables'}
            className="cf-btn"
            style={tabBtnStyle(activeTab === 'scopes')}
          >
            <Layers
              size={14}
              strokeWidth={1.5}
              color={activeTab === 'scopes' ? 'var(--accent-cyan)' : 'var(--text-muted)'}
            />
            <span>Scopes & variables</span>
            <span className="tabular-nums" style={countTextStyle()}>
              {scopeCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'stack'}
            onClick={() => handleSelectColumnOrTab('stack')}
            title={layoutMode === 'columns' ? 'Focus Call Stack column' : 'Show Call Stack'}
            className="cf-btn"
            style={tabBtnStyle(activeTab === 'stack')}
          >
            <Layers2
              size={14}
              strokeWidth={1.5}
              color={activeTab === 'stack' ? 'var(--accent-purple)' : 'var(--text-muted)'}
            />
            <span>Call stack</span>
            <span className="tabular-nums" style={countTextStyle()}>
              {stackCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'heap'}
            onClick={() => handleSelectColumnOrTab('heap')}
            title={layoutMode === 'columns' ? 'Focus Heap Memory column' : 'Show Heap Memory'}
            className="cf-btn"
            style={tabBtnStyle(activeTab === 'heap')}
          >
            <Database
              size={14}
              strokeWidth={1.5}
              color={activeTab === 'heap' ? 'var(--accent-amber)' : 'var(--text-muted)'}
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
          title={layoutMode === 'columns' ? 'Switch to single focused tab' : 'Switch to 3-column view'}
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
          <span>{layoutMode === 'columns' ? '3 columns' : 'Single tab'}</span>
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
            <div
              ref={scopesColRef}
              style={{
                flex: '1 1 38%',
                minWidth: 0,
                height: '100%',
                borderRadius: '12px',
                outline: activeTab === 'scopes' ? '1px solid rgba(56, 189, 248, 0.35)' : 'none'
              }}
            >
              <ScopePanel />
            </div>
            <div
              ref={stackColRef}
              style={{
                flex: '1 1 27%',
                minWidth: 0,
                height: '100%',
                borderRadius: '12px',
                outline: activeTab === 'stack' ? '1px solid rgba(167, 139, 250, 0.35)' : 'none'
              }}
            >
              <CallStackPanel />
            </div>
            <div
              ref={heapColRef}
              style={{
                flex: '1 1 35%',
                minWidth: 0,
                height: '100%',
                borderRadius: '12px',
                outline: activeTab === 'heap' ? '1px solid rgba(229, 169, 59, 0.35)' : 'none'
              }}
            >
              <HeapPanel />
            </div>
          </div>
        ) : (
          <div style={{ width: '100%', height: '100%', padding: '8px', overflow: 'hidden' }}>
            {activeTab === 'scopes' && <ScopePanel hideHeader />}
            {activeTab === 'stack' && <CallStackPanel hideHeader />}
            {activeTab === 'heap' && <HeapPanel hideHeader />}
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
