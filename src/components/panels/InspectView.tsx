/**
 * CodeFlow — Dedicated Full-Size Inspect View
 * 
 * Spacious, full-height runtime state inspection workspace.
 * Provides generous room for Lexical Scopes & Variables,
 * Call Stack activation frames, and Heap Memory allocation graphs.
 */

import React, { useState } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { ScopePanel } from './ScopePanel.js';
import { CallStackPanel } from './CallStackPanel.js';
import { HeapPanel } from './HeapPanel.js';
import {
  Layers,
  Layers2,
  Database,
  Columns,
  Maximize2
} from 'lucide-react';

export const InspectView: React.FC = () => {
  const activeTab = useWorkspaceStore((s) => s.activeTabRight);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTabRight);
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);

  const [layoutMode, setLayoutMode] = useState<'columns' | 'tabs'>('columns');

  const scopeCount = Object.keys(currentSnapshot?.environments || {}).length;
  const stackCount = (currentSnapshot?.callStack?.length || 0) + 1;
  const heapCount = Object.keys(currentSnapshot?.heap || {}).length;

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
      {/* Inspector Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 16px',
          borderBottom: '1px solid #1e293b',
          backgroundColor: '#0c1220',
          flexShrink: 0,
          gap: '12px'
        }}
      >
        {/* Tab Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto' }}>
          <button
            onClick={() => {
              setActiveTab('scopes');
              setLayoutMode('tabs');
            }}
            style={tabBtnStyle(layoutMode === 'tabs' && activeTab === 'scopes')}
          >
            <Layers size={13} color={layoutMode === 'tabs' && activeTab === 'scopes' ? '#38bdf8' : '#94a3b8'} />
            <span>Scopes & Variables</span>
            <span className="badge badge-cyan" style={{ fontSize: '9px', padding: '1px 5px' }}>
              {scopeCount}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('stack');
              setLayoutMode('tabs');
            }}
            style={tabBtnStyle(layoutMode === 'tabs' && activeTab === 'stack')}
          >
            <Layers2 size={13} color={layoutMode === 'tabs' && activeTab === 'stack' ? '#c084fc' : '#94a3b8'} />
            <span>Call Stack</span>
            <span className="badge badge-purple" style={{ fontSize: '9px', padding: '1px 5px' }}>
              {stackCount}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('heap');
              setLayoutMode('tabs');
            }}
            style={tabBtnStyle(layoutMode === 'tabs' && activeTab === 'heap')}
          >
            <Database size={13} color={layoutMode === 'tabs' && activeTab === 'heap' ? '#fbbf24' : '#94a3b8'} />
            <span>Heap Memory</span>
            <span className="badge badge-amber" style={{ fontSize: '9px', padding: '1px 5px' }}>
              {heapCount}
            </span>
          </button>
        </div>

        {/* Layout Mode Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            onClick={() => setLayoutMode(layoutMode === 'columns' ? 'tabs' : 'columns')}
            title={layoutMode === 'columns' ? 'Switch to single tab view' : 'Switch to 3-column view'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              backgroundColor: layoutMode === 'columns' ? '#1e293b' : 'transparent',
              color: layoutMode === 'columns' ? '#38bdf8' : '#94a3b8',
              border: '1px solid #334155',
              borderRadius: '6px',
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Columns size={12} />
            <span>{layoutMode === 'columns' ? 'Multi-Column' : 'Focused Tab'}</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
        {layoutMode === 'columns' ? (
          /* Multi-column spacious split */
          <div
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
          /* Focused single tab */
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
    padding: '4px 10px',
    borderRadius: '6px',
    backgroundColor: isActive ? '#1e293b' : 'transparent',
    color: isActive ? '#ffffff' : '#94a3b8',
    border: 'none',
    cursor: 'pointer',
    fontSize: '11px',
    fontWeight: 600,
    transition: 'all 0.15s ease'
  };
}
