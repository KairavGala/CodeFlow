/**
 * CodeFlow — Right Inspector Panel Container
 * 
 * Houses tabbed views for Variables & Scopes, Call Stack, and Heap Memory
 * with quick-switch headers and count badges.
 */

import React from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { ScopePanel } from './ScopePanel.js';
import { CallStackPanel } from './CallStackPanel.js';
import { HeapPanel } from './HeapPanel.js';
import { Layers, Layers2, Database } from 'lucide-react';

export const InspectorPanel: React.FC = () => {
  const activeTab = useWorkspaceStore((s) => s.activeTabRight);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTabRight);
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);

  const scopeCount = Object.keys(currentSnapshot?.environments || {}).length;
  const stackCount = (currentSnapshot?.callStack?.length || 0) + 1;
  const heapCount = Object.keys(currentSnapshot?.heap || {}).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
      {/* Top Tab Bar */}
      <div
        style={{
          height: '36px',
          backgroundColor: '#0d131f',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 8px',
          gap: '4px',
          overflowX: 'auto',
          scrollbarWidth: 'none',
          userSelect: 'none',
          flexShrink: 0
        }}
      >
        <button
          onClick={() => setActiveTab('scopes')}
          style={tabButtonStyle(activeTab === 'scopes')}
        >
          <Layers size={13} color={activeTab === 'scopes' ? '#38bdf8' : '#94a3b8'} />
          <span>Scopes</span>
          <span className="badge badge-cyan" style={{ fontSize: '9px', padding: '0 4px' }}>
            {scopeCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('stack')}
          style={tabButtonStyle(activeTab === 'stack')}
        >
          <Layers2 size={13} color={activeTab === 'stack' ? '#c084fc' : '#94a3b8'} />
          <span>Call Stack</span>
          <span className="badge badge-purple" style={{ fontSize: '9px', padding: '0 4px' }}>
            {stackCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('heap')}
          style={tabButtonStyle(activeTab === 'heap')}
        >
          <Database size={13} color={activeTab === 'heap' ? '#fbbf24' : '#94a3b8'} />
          <span>Heap</span>
          <span className="badge badge-amber" style={{ fontSize: '9px', padding: '0 4px' }}>
            {heapCount}
          </span>
        </button>
      </div>

      {/* Active Tab Content */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {activeTab === 'scopes' && <ScopePanel />}
        {activeTab === 'stack' && <CallStackPanel />}
        {activeTab === 'heap' && <HeapPanel />}
      </div>
    </div>
  );
};

function tabButtonStyle(isActive: boolean): React.CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 8px',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    backgroundColor: isActive ? '#131926' : 'transparent',
    color: isActive ? '#f8fafc' : '#94a3b8',
    border: '1px solid',
    borderColor: isActive ? 'var(--border-subtle)' : 'transparent',
    borderRadius: '5px',
    fontSize: '11px',
    fontWeight: isActive ? 600 : 500,
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  };
}
