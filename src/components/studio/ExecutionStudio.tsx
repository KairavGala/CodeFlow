/**
 * CodeFlow — Execution Studio Master Workspace (M7)
 * 
 * The primary interactive visual programming laboratory.
 * Connects PlaybackController, VisualStateAdapter, and specialized visualizers:
 * Execution Map, Control Flow / Decisions, Loop Engine, Function Stack, and Memory Heap.
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { useAiStore } from '../../store/aiStore.js';
import { adaptExecutionVisualState } from '../../visualisation/index.js';
import { DecisionVisualiser } from './DecisionVisualiser.js';
import { LoopVisualiser } from './LoopVisualiser.js';
import { FunctionVisualiser } from './FunctionVisualiser.js';
import { MemoryVisualiser } from './MemoryVisualiser.js';
import { ExecutionMap } from './ExecutionMap.js';
import {
  Compass,
  GitBranch,
  Repeat,
  Layers,
  Database,
  Sparkles,
  Maximize2,
  Minimize2,
  Activity
} from 'lucide-react';

export type StudioLens = 'map' | 'decisions' | 'loops' | 'functions' | 'memory';

interface ExecutionStudioProps {
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
}

export const ExecutionStudio: React.FC<ExecutionStudioProps> = ({
  isFocusMode = false,
  onToggleFocusMode
}) => {
  const session = useWorkspaceStore((s) => s.session);
  const currentStep = useWorkspaceStore((s) => s.currentStep);
  const jumpToStep = useWorkspaceStore((s) => s.jumpToStep);
  const selectedHeapId = useWorkspaceStore((s) => s.selectedHeapId);
  const setSelectedHeapId = useWorkspaceStore((s) => s.setSelectedHeapId);
  const askAiQuestion = useAiStore((s) => s.askQuestion);

  const [activeLens, setActiveLens] = useState<StudioLens>('map');
  const [autoLens, setAutoLens] = useState<boolean>(true);

  // Compute visual state deterministically for current session and step
  const visualState = useMemo(() => {
    return adaptExecutionVisualState(session, currentStep);
  }, [session, currentStep]);

  // Auto-switch lens to match current step activity if autoLens is active
  useEffect(() => {
    if (!autoLens || !visualState.currentEvent) return;
    const type = visualState.currentEvent.type;

    if (type === 'condition_evaluate' || type === 'branch_enter') {
      setActiveLens('decisions');
    } else if (type === 'loop_iteration') {
      setActiveLens('loops');
    } else if (type === 'function_call' || type === 'function_return') {
      setActiveLens('functions');
    } else if (
      type === 'heap_allocate' ||
      type === 'property_change' ||
      type === 'element_change'
    ) {
      setActiveLens('memory');
    }
  }, [visualState.currentEvent, autoLens]);

  const LENSES: Array<{ id: StudioLens; label: string; icon: React.ReactNode; badge?: number | string }> = [
    {
      id: 'map',
      label: 'Execution Map',
      icon: <Compass size={13} />,
      badge: visualState.executionMap.nodes.length || undefined
    },
    {
      id: 'decisions',
      label: 'Decisions',
      icon: <GitBranch size={13} />,
      badge: visualState.decisionHistory.length || undefined
    },
    {
      id: 'loops',
      label: 'Loops',
      icon: <Repeat size={13} />,
      badge: visualState.loop ? `#${visualState.loop.currentIteration}` : undefined
    },
    {
      id: 'functions',
      label: 'Functions',
      icon: <Layers size={13} />,
      badge: visualState.callStack.length || undefined
    },
    {
      id: 'memory',
      label: 'Memory',
      icon: <Database size={13} />,
      badge: Object.keys(visualState.heapEntities).length || undefined
    }
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        backgroundColor: '#0a0f1d',
        border: '1px solid #1e293b',
        borderRadius: '8px',
        overflow: 'hidden'
      }}
    >
      {/* 1. Studio Navigation Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 10px',
          backgroundColor: '#080c16',
          borderBottom: '1px solid #1e293b',
          flexShrink: 0,
          gap: '8px',
          overflowX: 'auto',
          scrollbarWidth: 'none'
        }}
      >
        {/* Left: Studio Brand + Lenses Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, overflowX: 'auto', scrollbarWidth: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', paddingRight: '8px', borderRight: '1px solid #1e293b', flexShrink: 0 }}>
            <Activity size={14} color="#38bdf8" />
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#f1f5f9', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
              STUDIO
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '3px', overflowX: 'auto', scrollbarWidth: 'none', flexShrink: 1 }}>
            {LENSES.map((lens) => {
              const isActive = activeLens === lens.id;
              return (
                <button
                  key={lens.id}
                  onClick={() => {
                    setActiveLens(lens.id);
                    setAutoLens(false);
                  }}
                  title={lens.label}
                  aria-label={lens.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 7px',
                    borderRadius: '5px',
                    backgroundColor: isActive ? '#0f172a' : 'transparent',
                    border: `1px solid ${isActive ? '#0284c7' : 'transparent'}`,
                    color: isActive ? '#38bdf8' : '#94a3b8',
                    fontSize: '11px',
                    fontWeight: isActive ? 600 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    transition: 'all 0.15s ease'
                  }}
                >
                  {lens.icon}
                  <span className="studio-lens-text">{lens.label}</span>
                  {lens.badge !== undefined && (
                    <span
                      style={{
                        fontSize: '9px',
                        padding: '1px 5px',
                        borderRadius: '999px',
                        backgroundColor: isActive ? '#0369a1' : '#1e293b',
                        color: isActive ? '#ffffff' : '#94a3b8',
                        fontWeight: 600
                      }}
                    >
                      {lens.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Auto-Lens Pill + Focus Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
          <button
            onClick={() => setAutoLens(!autoLens)}
            title="Auto-switch visualization lens based on executing statement type"
            style={{
              fontSize: '10px',
              padding: '2px 7px',
              borderRadius: '4px',
              backgroundColor: autoLens ? '#064e3b' : '#1e293b',
              color: autoLens ? '#34d399' : '#94a3b8',
              border: `1px solid ${autoLens ? '#059669' : '#334155'}`,
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            AUTO-LENS {autoLens ? 'ON' : 'OFF'}
          </button>

          {onToggleFocusMode && (
            <button
              onClick={onToggleFocusMode}
              title={isFocusMode ? 'Restore standard multi-panel layout' : 'Maximize Execution Studio focus mode'}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                padding: '4px',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#f1f5f9')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
            >
              {isFocusMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          )}
        </div>
      </div>

      {/* 2. Telemetry HUD Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          backgroundColor: '#0c1324',
          borderBottom: '1px solid #162035',
          fontSize: '11px',
          color: '#94a3b8',
          flexShrink: 0,
          gap: '8px',
          overflowX: 'auto',
          scrollbarWidth: 'none'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              color: '#38bdf8',
              fontWeight: 600,
              backgroundColor: '#0c2238',
              padding: '1px 6px',
              borderRadius: '4px',
              border: '1px solid #0369a1'
            }}
          >
            {visualState.aiContext.activeConcept}
          </span>
          <span style={{ color: '#cbd5e1' }}>
            {visualState.aiContext.visualSummary}
          </span>
        </div>

        {/* AI Quick Prompt */}
        {visualState.aiContext.suggestedActions.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '10.5px', color: '#64748b' }}>Quick Action:</span>
            {visualState.aiContext.suggestedActions.slice(0, 1).map((act, i) => (
              <button
                key={i}
                onClick={() => askAiQuestion(act.questionType as any, act.prompt)}
                title={act.prompt}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: '#172554',
                  border: '1px solid #1d4ed8',
                  borderRadius: '4px',
                  padding: '2px 8px',
                  color: '#93c5fd',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Sparkles size={10} color="#38bdf8" />
                <span>{act.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. Active Lens Workspace */}
      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        {activeLens === 'map' && (
          <ExecutionMap
            map={visualState.executionMap}
            onJumpToStep={jumpToStep}
          />
        )}

        {activeLens === 'decisions' && (
          <DecisionVisualiser
            decision={visualState.decision}
            history={visualState.decisionHistory}
            onJumpToStep={jumpToStep}
          />
        )}

        {activeLens === 'loops' && (
          <LoopVisualiser
            loop={visualState.loop}
            onJumpToStep={jumpToStep}
          />
        )}

        {activeLens === 'functions' && (
          <FunctionVisualiser
            callStack={visualState.callStack}
            activeFunction={visualState.activeFunction}
            recursionTree={visualState.recursionTree}
            isRecursive={visualState.isRecursive}
            onJumpToStep={jumpToStep}
          />
        )}

        {activeLens === 'memory' && (
          <MemoryVisualiser
            heapEntities={visualState.heapEntities}
            references={visualState.references}
            variables={visualState.variables}
            selectedHeapId={selectedHeapId}
            onSelectHeapId={setSelectedHeapId}
          />
        )}
      </div>
    </div>
  );
};
