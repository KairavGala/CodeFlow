/**
 * CodeFlow — Central Workspace Zustand Store
 * 
 * Coordinates code editor source, Web Worker execution dispatch,
 * PlaybackController subscriptions, and fine-grained snapshot state for UI panels.
 */

import { create } from 'zustand';
import {
  ExecutionEvent,
  ExecutionResult,
  ExecutionSession,
  ExecutionSnapshot,
  PlaybackController,
  PlaybackState,
  PlaybackStatus,
  WorkerBridge
} from '../engine/index.js';
import { SerializableError } from '../engine/types/error.js';
import { DEFAULT_EXAMPLE, EXAMPLE_PROGRAMS } from '../examples/examplePrograms.js';

function resolveExampleId(code: string): string {
  const match = EXAMPLE_PROGRAMS.find((example) => example.code === code);
  return match ? match.id : 'custom';
}

export type WorkspaceView =
  | 'code'
  | 'visualise'
  | 'inspect'
  | 'console'
  | 'studio'
  | 'classic'
  | 'focus';

export interface WorkspaceState {
  // Source Code & Editor
  sourceCode: string;
  activeExampleId: string;
  lastExecutedCode: string | null;
  isTraceStale: boolean;
  setSourceCode: (code: string) => void;

  // Execution Lifecycle
  isExecuting: boolean;
  status: 'idle' | 'executing' | 'ready' | 'error';
  error: SerializableError | null;
  isErrorBannerDismissed: boolean;
  dismissErrorBanner: () => void;
  activeLine: number | null;
  activeColumn: number | null;
  errorLine: number | null;

  // Session & Playback
  session: ExecutionSession | null;
  playbackState: PlaybackState | null;
  currentStep: number;
  totalSteps: number;
  currentSnapshot: ExecutionSnapshot | null;
  currentEvent: ExecutionEvent | null;
  playbackStatus: PlaybackStatus;
  speedMs: number;
  canStepForward: boolean;
  canStepBackward: boolean;

  // UI Selection State
  selectedHeapId: string | null;
  setSelectedHeapId: (id: string | null) => void;
  activeTabRight: 'scopes' | 'stack' | 'heap';
  setActiveTabRight: (tab: 'scopes' | 'stack' | 'heap') => void;
  workspaceView: WorkspaceView;
  setWorkspaceView: (view: WorkspaceView) => void;
  isBottomDrawerOpen: boolean;
  toggleBottomDrawer: () => void;
  setBottomDrawerOpen: (open: boolean) => void;

  // Actions
  runExecution: () => Promise<void>;
  cancelExecution: () => void;
  resetExecution: () => void;
  firstStep: () => void;
  lastStep: () => void;
  nextStep: () => void;
  previousStep: () => void;
  jumpToStep: (step: number) => void;
  play: () => void;
  pause: () => void;
  setSpeed: (ms: number) => void;
  loadExample: (code: string, exampleId?: string) => void;
}

let activeBridge: WorkerBridge | null = null;
let activeUnsubscribe: (() => void) | null = null;

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  sourceCode: DEFAULT_EXAMPLE,
  activeExampleId: resolveExampleId(DEFAULT_EXAMPLE),
  lastExecutedCode: null,
  isTraceStale: false,
  setSourceCode: (code: string) => {
    const { session, lastExecutedCode } = get();
    set({
      sourceCode: code,
      activeExampleId: resolveExampleId(code),
      isTraceStale: Boolean(session && lastExecutedCode !== null && code !== lastExecutedCode)
    });
  },

  isExecuting: false,
  status: 'idle',
  error: null,
  isErrorBannerDismissed: false,
  dismissErrorBanner: () => set({ isErrorBannerDismissed: true }),
  activeLine: null,
  activeColumn: null,
  errorLine: null,

  session: null,
  playbackState: null,
  currentStep: 0,
  totalSteps: 0,
  currentSnapshot: null,
  currentEvent: null,
  playbackStatus: 'idle',
  speedMs: 500,
  canStepForward: false,
  canStepBackward: false,

  selectedHeapId: null,
  setSelectedHeapId: (id) => set({ selectedHeapId: id }),
  activeTabRight: 'scopes',
  setActiveTabRight: (tab) => set({ activeTabRight: tab }),
  workspaceView: 'code',
  setWorkspaceView: (view) => set({ workspaceView: view }),
  isBottomDrawerOpen: false,
  toggleBottomDrawer: () => set((s) => ({ isBottomDrawerOpen: !s.isBottomDrawerOpen })),
  setBottomDrawerOpen: (open) => set({ isBottomDrawerOpen: open }),

  runExecution: async () => {
    const { sourceCode } = get();
    if (!sourceCode.trim()) {
      set({ status: 'idle', error: null, session: null });
      return;
    }

    // Clean up any ongoing execution / timers
    if (activeUnsubscribe) {
      activeUnsubscribe();
      activeUnsubscribe = null;
    }
    if (activeBridge) {
      activeBridge.dispose();
      activeBridge = null;
    }

    set({
      isExecuting: true,
      status: 'executing',
      error: null,
      isErrorBannerDismissed: false,
      errorLine: null,
      activeLine: null,
      activeColumn: null,
      isTraceStale: false
    });

    activeBridge = new WorkerBridge({ defaultTimeoutMs: 3000 });

    try {
      const result: ExecutionResult = await activeBridge.execute(sourceCode, {
        recording: true
      });

      const session = new ExecutionSession(sourceCode, result);

      // Subscribe to PlaybackController state changes
      activeUnsubscribe = session.playback.subscribe((state: PlaybackState) => {
        const line = state.currentSnapshot?.location?.line ?? null;
        const col = state.currentSnapshot?.location?.column ?? null;

        set({
          playbackState: state,
          currentStep: state.stepIndex,
          totalSteps: state.totalSteps,
          currentSnapshot: state.currentSnapshot,
          currentEvent: state.currentEvent,
          playbackStatus: state.status,
          canStepForward: state.canStepForward,
          canStepBackward: state.canStepBackward,
          speedMs: state.speedMs,
          activeLine: line,
          activeColumn: col
        });
      });

      if (result.success) {
        set({
          isExecuting: false,
          status: 'ready',
          session,
          lastExecutedCode: sourceCode,
          isTraceStale: false,
          error: null,
          isErrorBannerDismissed: false,
          errorLine: null
        });
      } else {
        const errLine = result.error?.location?.line ?? null;
        set({
          isExecuting: false,
          status: 'error',
          session,
          lastExecutedCode: sourceCode,
          isTraceStale: false,
          error: result.error ?? null,
          isErrorBannerDismissed: false,
          errorLine: errLine
        });
      }
    } catch (err: any) {
      set({
        isExecuting: false,
        status: 'error',
        session: null,
        lastExecutedCode: sourceCode,
        isTraceStale: false,
        isErrorBannerDismissed: false,
        error: {
          name: err?.name || 'ExecutionError',
          category: 'RUNTIME_GENERAL',
          message: err?.message || String(err),
          location: null
        },
        errorLine: null,
        activeLine: null
      });
    }
  },

  cancelExecution: () => {
    if (activeBridge) {
      activeBridge.cancel();
      activeBridge = null;
    }
    set({
      isExecuting: false,
      status: 'idle'
    });
  },

  resetExecution: () => {
    const { session } = get();
    if (session) {
      session.dispose();
    }
    if (activeUnsubscribe) {
      activeUnsubscribe();
      activeUnsubscribe = null;
    }
    if (activeBridge) {
      activeBridge.dispose();
      activeBridge = null;
    }

    set({
      isExecuting: false,
      status: 'idle',
      session: null,
      lastExecutedCode: null,
      isTraceStale: false,
      playbackState: null,
      currentStep: 0,
      totalSteps: 0,
      currentSnapshot: null,
      currentEvent: null,
      playbackStatus: 'idle',
      activeLine: null,
      activeColumn: null,
      error: null,
      isErrorBannerDismissed: false,
      errorLine: null,
      selectedHeapId: null
    });
  },

  firstStep: () => {
    const { session } = get();
    session?.playback.firstStep();
  },

  lastStep: () => {
    const { session } = get();
    session?.playback.lastStep();
  },

  nextStep: () => {
    const { session } = get();
    session?.playback.nextStep();
  },

  previousStep: () => {
    const { session } = get();
    session?.playback.previousStep();
  },

  jumpToStep: (step: number) => {
    const { session } = get();
    session?.playback.jumpToStep(step);
  },

  play: () => {
    const { session } = get();
    session?.playback.play();
  },

  pause: () => {
    const { session } = get();
    session?.playback.pause();
  },

  setSpeed: (speedMs: number) => {
    const { session } = get();
    session?.playback.setSpeed(speedMs);
    set({ speedMs });
  },

  loadExample: (code: string, exampleId?: string) => {
    const { resetExecution } = get();
    resetExecution();
    set({
      sourceCode: code,
      activeExampleId: exampleId ?? resolveExampleId(code),
      lastExecutedCode: null,
      isTraceStale: false
    });
  }
}));
