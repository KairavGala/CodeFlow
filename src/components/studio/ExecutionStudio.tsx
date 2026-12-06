/**
 * CodeFlow — Execution Studio Master Workspace
 *
 * The primary interactive visual programming laboratory.
 * Connects PlaybackController, VisualStateAdapter, and specialized visualisers:
 * Execution Map, Control Flow / Decisions, Loop Engine, Function Stack, and Memory Heap.
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import { useAiStore } from '../../store/aiStore.js';
import { adaptExecutionVisualState } from '../../visualisation/index.js';
import { extractBuiltinHeapOwners, formatTelemetryText } from '../../utils/formatTelemetry.js';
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
  MessageSquareCode,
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
  const currentSnapshot = useWorkspaceStore((s) => s.currentSnapshot);
  const jumpToStep = useWorkspaceStore((s) => s.jumpToStep);
  const selectedHeapId = useWorkspaceStore((s) => s.selectedHeapId);
  const setSelectedHeapId = useWorkspaceStore((s) => s.setSelectedHeapId);
  const askAiQuestion = useAiStore((s) => s.askQuestion);

  const [activeLens, setActiveLens] = useState<StudioLens>('map');
  const [autoLens, setAutoLens] = useState<boolean>(true);

  const visualState = useMemo(() => {
    return adaptExecutionVisualState(session, currentStep);
  }, [session, currentStep]);

  const builtinHeapOwners = useMemo(() => {
    return extractBuiltinHeapOwners(currentSnapshot, visualState.variables);
  }, [currentSnapshot, visualState.variables]);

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
      icon: <Compass size={14} strokeWidth={1.5} />,
      badge: visualState.executionMap.nodes.length || undefined
    },
    {
      id: 'decisions',
      label: 'Decisions',
      icon: <GitBranch size={14} strokeWidth={1.5} />,
      badge: visualState.decisionHistory.length || undefined
    },
    {
      id: 'loops',
      label: 'Loops',
      icon: <Repeat size={14} strokeWidth={1.5} />,
      badge: visualState.loop ? `${visualState.loop.currentIteration}` : undefined
    },
    {
      id: 'functions',
      label: 'Functions',
      icon: <Layers size={14} strokeWidth={1.5} />,
      badge: visualState.callStack.length || undefined
    },
    {
      id: 'memory',
      label: 'Memory',
      icon: <Database size={14} strokeWidth={1.5} />,
      badge: Object.keys(visualState.heapEntities).length || undefined
    }
  ];

  return (
    <div className="panel-container" style={{ height: '100%', width: '100%' }}>
      {/* 1. Studio Navigation Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: '38px',
          padding: '4px 12px',
          backgroundColor: 'var(--bg-panel-header)',
          borderBottom: '1px solid var(--border-subtle)',
          flexShrink: 0,
          gap: '8px',
          overflowX: 'auto',
          scrollbarWidth: 'none'
        }}
      >
        {/* Left: Studio Label + Lens Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, overflowX: 'auto', scrollbarWidth: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingRight: '10px', borderRight: '1px solid var(--border-subtle)', flexShrink: 0 }}>
            <Activity size={14} strokeWidth={1.5} color="var(--accent-cyan)" />
            <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
              Studio
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflowX: 'auto', scrollbarWidth: 'none', flexShrink: 1 }}>
            {LENSES.map((lens) => {
              const isActive = activeLens === lens.id;
              return (
                <button
                  type="button"
                  key={lens.id}
                  onClick={() => {
                    setActiveLens(lens.id);
                    setAutoLens(false);
                  }}
                  title={lens.label}
                  aria-label={lens.label}
                  className="cf-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    height: '28px',
                    padding: '0 8px',
                    borderRadius: '6px',
                    backgroundColor: isActive ? 'var(--bg-surface-active)' : 'transparent',
                    border: `1px solid ${isActive ? 'var(--border-muted)' : 'transparent'}`,
                    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: isActive ? 500 : 400,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    boxShadow: isActive ? 'var(--highlight-top)' : 'none'
                  }}
                >
                  <span style={{ color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                    {lens.icon}
                  </span>
                  <span className="studio-lens-text">{lens.label}</span>
                  {lens.badge !== undefined && (
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: '11px',
                        fontFamily: 'var(--font-mono)',
                        color: isActive ? 'var(--text-primary)' : 'var(--text-muted)'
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

        {/* Right: Auto-lens toggle + Optional Focus Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setAutoLens(!autoLens)}
            title="Auto-switch visualization lens based on executing statement type"
            className="cf-btn"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              height: '26px',
              fontSize: '11px',
              padding: '0 8px',
              borderRadius: '6px',
              backgroundColor: autoLens ? 'var(--bg-surface-active)' : 'transparent',
              color: autoLens ? 'var(--text-primary)' : 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
              cursor: 'pointer',
              fontWeight: 500,
              whiteSpace: 'nowrap'
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: autoLens ? 'var(--accent-emerald)' : 'var(--text-muted)'
              }}
            />
            <span>Auto-lens</span>
          </button>

          {onToggleFocusMode && (
            <button
              type="button"
              onClick={onToggleFocusMode}
              title={isFocusMode ? 'Restore standard multi-panel layout' : 'Maximize Execution Studio focus mode'}
              className="cf-btn"
              style={{
                background: 'transparent',
                border: '1px solid transparent',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: '4px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              {isFocusMode ? <Minimize2 size={14} strokeWidth={1.5} /> : <Maximize2 size={14} strokeWidth={1.5} />}
            </button>
          )}
        </div>
      </div>

      {/* 2. Telemetry HUD Strip */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          backgroundColor: 'var(--bg-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
          fontSize: '12px',
          color: 'var(--text-secondary)',
          flexShrink: 0,
          gap: '12px',
          overflowX: 'auto',
          scrollbarWidth: 'none'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span className="badge badge-neutral" style={{ flexShrink: 0, color: 'var(--accent-cyan)' }}>
            {visualState.aiContext.activeConcept}
          </span>
          <span
            title={formatTelemetryText(visualState.aiContext.visualSummary)}
            style={{
              color: 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {formatTelemetryText(visualState.aiContext.visualSummary)}
          </span>
        </div>

        {/* Local Explain Quick Trigger */}
        {visualState.aiContext.suggestedActions.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            {visualState.aiContext.suggestedActions.slice(0, 1).map((act, i) => (
              <button
                type="button"
                key={i}
                onClick={() => askAiQuestion(act.questionType as any, act.prompt)}
                title={act.prompt}
                className="cf-btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  height: '24px',
                  backgroundColor: 'var(--bg-surface-active)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '6px',
                  padding: '0 8px',
                  color: 'var(--text-primary)',
                  fontSize: '11px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <MessageSquareCode size={12} strokeWidth={1.5} color="var(--accent-cyan)" />
                <span>{act.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. Active Lens Workspace */}
      <div style={{ flex: 1, minHeight: 0, position: 'relative', backgroundColor: 'var(--bg-panel)' }}>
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
            builtinOwners={builtinHeapOwners}
          />
        )}
      </div>
    </div>
  );
};
