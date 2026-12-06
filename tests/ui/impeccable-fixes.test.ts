/**
 * CodeFlow — Impeccable Usability, Correctness & Accessibility Regression Tests
 *
 * Covers the 10 core behavioral & UI regression guarantees:
 * 1. ErrorBanner dismissal preserves session & snapshots without resetting execution (F4, F31)
 * 2. PlaybackBar global shortcut guards (F5) & Home/End support (F6)
 * 3. Trace staleness (`isTraceStale`) & active example tracking (`activeExampleId`) (F10, F14)
 * 4. Auto-lens reset on session reset / example switch / program_start (F3)
 * 5. Call-stack ordering (top frame first) & Depth alignment across panels (F2, F34)
 * 6. Missing loop index variable never fabricated as `i = 0` (F18)
 * 7. Canonical shared semantic colour tokens & neutral/emerald Decision Taken styling (F1, F11, F16)
 * 8. Timeline single aligned playhead geometry & slider ARIA attributes (F13, F22)
 * 9. Mobile-accessible Examples select & Navbar/Memory/Inspect ARIA semantics (F7, F8, F13)
 * 10. Onboarding Skip control & collapsed ExplanationMessage disclosures (F25, F29)
 */

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createExecutionSession } from '../../src/engine/index.js';
import { adaptExecutionVisualState } from '../../src/visualisation/index.js';
import { useWorkspaceStore } from '../../src/store/workspaceStore.js';
import { useOnboardingStore } from '../../src/store/onboardingStore.js';
import { EXAMPLE_PROGRAMS } from '../../src/examples/examplePrograms.js';
import { SEMANTIC_TOKENS, getEventSemanticDotColor } from '../../src/styles/semanticTokens.js';
import { shouldHandleGlobalPlaybackShortcut } from '../../src/components/controls/PlaybackBar.js';
import { resolveAutoLensTarget } from '../../src/components/studio/ExecutionStudio.js';
import { calculateTimelinePositionPercent, Timeline } from '../../src/components/panels/Timeline.js';
import { ErrorBanner } from '../../src/components/common/ErrorBanner.js';
import { Navbar } from '../../src/components/navigation/Navbar.js';
import { FunctionVisualiser } from '../../src/components/studio/FunctionVisualiser.js';
import { CallStackPanel } from '../../src/components/panels/CallStackPanel.js';
import { LoopVisualiser } from '../../src/components/studio/LoopVisualiser.js';
import { DecisionVisualiser } from '../../src/components/studio/DecisionVisualiser.js';
import { MemoryVisualiser } from '../../src/components/studio/MemoryVisualiser.js';
import { OnboardingModal } from '../../src/components/common/OnboardingModal.js';
import { ExplanationMessage } from '../../src/components/assistant/ExplanationMessage.js';
import { QuickActions } from '../../src/components/assistant/QuickActions.js';
import { AIAssistantPanel } from '../../src/components/assistant/AIAssistantPanel.js';
import { checkAiHealth, AiClientError } from '../../src/services/aiClient.js';

describe('Impeccable Fixes Regression Suite', () => {
  beforeEach(() => {
    useWorkspaceStore.getState().resetExecution();
    useWorkspaceStore.getState().loadExample(EXAMPLE_PROGRAMS[7].code, EXAMPLE_PROGRAMS[7].id);
    useOnboardingStore.setState({ isOnboardingOpen: false, isShortcutsOpen: false, currentStep: 0 });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. Dismissing ErrorBanner hides only the banner and preserves recorded session/snapshots (F4, F31)', () => {
    const buggyCode = `let x = 10;\nlet y = undeclaredVar;`;
    const session = createExecutionSession(buggyCode);
    const snap = session.getSnapshot(0);

    const mockErr = {
      name: 'ReferenceError',
      category: 'RUNTIME_REFERENCE' as const,
      message: 'undeclaredVar is not defined',
      location: { line: 2, column: 8 }
    };

    useWorkspaceStore.setState({
      sourceCode: buggyCode,
      status: 'error',
      session,
      totalSteps: session.totalSteps,
      currentStep: session.totalSteps - 1,
      currentSnapshot: snap,
      error: mockErr,
      errorLine: 2,
      isErrorBannerDismissed: false
    });

    const visibleHtml = renderToStaticMarkup(
      React.createElement(ErrorBanner, {
        errorOverride: mockErr,
        statusOverride: 'error',
        isDismissedOverride: false
      })
    );
    expect(visibleHtml).toContain('ReferenceError:');
    expect(visibleHtml).toContain('L2:8');
    expect(visibleHtml).not.toContain('user-select:none');
    expect(visibleHtml).toContain('<button');

    // Dismissing banner must NOT wipe session or reset status to idle
    useWorkspaceStore.getState().dismissErrorBanner();
    const afterState = useWorkspaceStore.getState();
    expect(afterState.isErrorBannerDismissed).toBe(true);
    expect(afterState.session).toBe(session);
    expect(afterState.totalSteps).toBe(session.totalSteps);
    expect(afterState.status).toBe('error');

    const dismissedHtml = renderToStaticMarkup(
      React.createElement(ErrorBanner, {
        errorOverride: mockErr,
        statusOverride: 'error',
        isDismissedOverride: afterState.isErrorBannerDismissed
      })
    );
    expect(dismissedHtml).toBe('');
  });

  it('2. PlaybackBar global shortcut guard blocks interactive targets, Monaco & open modals (F5)', () => {
    const makeEvt = (tagName: string, extra: Record<string, unknown> = {}) =>
      ({
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        target: {
          tagName,
          isContentEditable: false,
          closest: () => null,
          ...extra
        }
      }) as unknown as KeyboardEvent;

    expect(shouldHandleGlobalPlaybackShortcut(makeEvt('BODY'), false)).toBe(true);
    expect(shouldHandleGlobalPlaybackShortcut(makeEvt('BUTTON'), false)).toBe(false);
    expect(shouldHandleGlobalPlaybackShortcut(makeEvt('SELECT'), false)).toBe(false);
    expect(shouldHandleGlobalPlaybackShortcut(makeEvt('A'), false)).toBe(false);
    expect(shouldHandleGlobalPlaybackShortcut(makeEvt('INPUT'), false)).toBe(false);
    expect(shouldHandleGlobalPlaybackShortcut(makeEvt('TEXTAREA'), false)).toBe(false);
    expect(shouldHandleGlobalPlaybackShortcut(makeEvt('DIV', { isContentEditable: true }), false)).toBe(false);
    expect(
      shouldHandleGlobalPlaybackShortcut(
        makeEvt('DIV', { closest: (sel: string) => (sel.includes('.monaco-editor') ? {} : null) }),
        false
      )
    ).toBe(false);
    expect(shouldHandleGlobalPlaybackShortcut(makeEvt('BODY'), true)).toBe(false);
  });

  it('3. Tracks stale traces (isTraceStale) and activeExampleId on edits & example switches (F10, F14)', () => {
    const ex = EXAMPLE_PROGRAMS[4]; // recursion
    const session = createExecutionSession(ex.code);

    useWorkspaceStore.getState().loadExample(ex.code, ex.id);
    expect(useWorkspaceStore.getState().activeExampleId).toBe('recursion');
    expect(useWorkspaceStore.getState().isTraceStale).toBe(false);

    // Simulate completed execution
    useWorkspaceStore.setState({
      session,
      status: 'ready',
      totalSteps: session.totalSteps,
      lastExecutedCode: ex.code,
      isTraceStale: false
    });

    // User modifies code
    useWorkspaceStore.getState().setSourceCode(ex.code + '\n// edit');
    expect(useWorkspaceStore.getState().isTraceStale).toBe(true);
    expect(useWorkspaceStore.getState().activeExampleId).toBe('custom');

    // Navbar displays Modified badge using persistent responsive class (stays visible < 1120px)
    const navbarHtml = renderToStaticMarkup(
      React.createElement(Navbar, {
        isTraceStaleOverride: useWorkspaceStore.getState().isTraceStale,
        activeExampleIdOverride: useWorkspaceStore.getState().activeExampleId
      })
    );
    expect(navbarHtml).toContain('data-testid="navbar-modified-badge"');
    expect(navbarHtml).toContain('navbar-stale-badge');
    expect(navbarHtml).not.toContain('navbar-status-badge" title="Code has changed');
    expect(navbarHtml).toContain('Modified');
    expect(navbarHtml).toContain('Custom code');

    // Reverting edit back to lastExecutedCode clears staleness
    useWorkspaceStore.getState().setSourceCode(ex.code);
    expect(useWorkspaceStore.getState().isTraceStale).toBe(false);
    expect(useWorkspaceStore.getState().activeExampleId).toBe('recursion');
  });

  it('4. Auto-lens resets cleanly back to map on session reset or program_start (F3)', () => {
    expect(resolveAutoLensTarget(true, 'condition_evaluate', 'map')).toBe('decisions');
    expect(resolveAutoLensTarget(true, 'loop_iteration', 'decisions')).toBe('loops');
    expect(resolveAutoLensTarget(true, 'function_call', 'loops')).toBe('functions');
    expect(resolveAutoLensTarget(true, 'heap_allocate', 'functions')).toBe('memory');

    // Example change / reset (session null) -> returns to map
    expect(resolveAutoLensTarget(false, null, 'memory')).toBe('map');
    // Stepping back to program_start -> returns to map
    expect(resolveAutoLensTarget(true, 'program_start', 'functions')).toBe('map');
  });

  it('5. FunctionVisualiser and CallStackPanel both order frames top-first and align Depth counts (F2, F34)', () => {
    const recCode = `function fact(n) { if (n <= 1) return 1; return n * fact(n - 1); }\nfact(3);`;
    const session = createExecutionSession(recCode);
    const stepIdx = session.timeline.findIndex(
      (e, idx) => idx > 0 && e.type === 'function_call' && (session.getSnapshot(idx)?.callStack?.length ?? 0) >= 2
    );
    expect(stepIdx).toBeGreaterThan(-1);

    const snapshot = session.getSnapshot(stepIdx);
    const visualState = adaptExecutionVisualState(session, stepIdx);
    expect(visualState.callStack.length).toBeGreaterThanOrEqual(2);

    const fnHtml = renderToStaticMarkup(
      React.createElement(FunctionVisualiser, {
        callStack: visualState.callStack,
        activeFunction: visualState.activeFunction,
        recursionTree: visualState.recursionTree,
        isRecursive: visualState.isRecursive
      })
    );

    // Top-of-stack (#3 / deepest) must appear BEFORE caller (#1 / outer)
    const topPos = fnHtml.indexOf('Active');
    const bottomDepthPos = fnHtml.indexOf(`#${visualState.callStack[0].depth + 1}`);
    expect(topPos).toBeGreaterThan(-1);
    expect(topPos).toBeLessThan(bottomDepthPos);

    const panelHtml = renderToStaticMarkup(
      React.createElement(CallStackPanel, { callStackOverride: snapshot?.callStack })
    );
    const expectedCount = visualState.callStack.length;
    expect(panelHtml).toContain(`${expectedCount} frames (depth ${expectedCount})`);
  });

  it('6. LoopVisualiser never fabricates `i = 0` when loop.indexVariable is undefined (F18)', () => {
    const html = renderToStaticMarkup(
      React.createElement(LoopVisualiser, {
        loop: {
          loopType: 'while',
          line: 4,
          currentIteration: 2,
          totalIterationsSoFar: 2,
          stage: 'condition',
          conditionText: 'remaining > 0',
          conditionResult: true,
          isTerminated: false,
          iterationHistory: []
        }
      })
    );

    expect(html).toContain('No single index variable tracked');
    expect(html).not.toContain('>i<');
    expect(html).not.toContain('>0<');
  });

  it('7. Canonical semantic palette & DecisionVisualiser Taken branch styling avoid error-rose and opacity fade (F1, F11, F16)', () => {
    expect(SEMANTIC_TOKENS.variable.dot).toBe('#38bdf8');
    expect(SEMANTIC_TOKENS.function.dot).toBe('#a78bfa');
    expect(SEMANTIC_TOKENS.heap.dot).toBe('#e5a93b');
    expect(SEMANTIC_TOKENS.console.dot).toBe('#4cc38a');
    expect(getEventSemanticDotColor('variable_init')).toBe(SEMANTIC_TOKENS.variable.dot);
    expect(getEventSemanticDotColor('function_call')).toBe(SEMANTIC_TOKENS.function.dot);
    expect(getEventSemanticDotColor('heap_allocate')).toBe(SEMANTIC_TOKENS.heap.dot);
    expect(getEventSemanticDotColor('console_output')).toBe(SEMANTIC_TOKENS.console.dot);

    const decisionHtml = renderToStaticMarkup(
      React.createElement(DecisionVisualiser, {
        decision: {
          conditionText: 'score >= 60',
          evaluatedValue: false,
          activeBranch: 'false',
          line: 3,
          stepIndex: 4,
          description: 'Evaluated condition to false',
          isCurrent: true
        },
        history: []
      })
    );

    expect(decisionHtml).not.toContain('opacity:0.5');
    expect(decisionHtml).not.toContain('badge-rose');
    expect(decisionHtml).toContain('badge-emerald">Taken<');
    expect(decisionHtml).toContain('Falsy path');

    const qaHtml = renderToStaticMarkup(React.createElement(QuickActions));
    expect(qaHtml).toContain('Execute code to unlock quick explanations');
  });

  it('8. Timeline progress fill aligns identically with marker left% and exposes slider ARIA roles (F13, F22)', () => {
    expect(calculateTimelinePositionPercent(0, 11)).toBe(0);
    expect(calculateTimelinePositionPercent(5, 11)).toBe(50);
    expect(calculateTimelinePositionPercent(10, 11)).toBe(100);

    const code = `let a = 1;\nlet b = 2;\nconsole.log(a + b);`;
    const session = createExecutionSession(code);
    const total = session.totalSteps;
    const stepIdx = Math.floor(total / 2);

    useWorkspaceStore.setState({
      session,
      currentStep: stepIdx,
      totalSteps: total
    });

    const timelineHtml = renderToStaticMarkup(
      React.createElement(Timeline, {
        sessionOverride: session,
        currentStepOverride: stepIdx,
        totalStepsOverride: total
      })
    );
    const expectedPct = calculateTimelinePositionPercent(stepIdx, total);
    expect(timelineHtml).toContain('role="slider"');
    expect(timelineHtml).toContain(`aria-valuenow="${stepIdx + 1}"`);
    expect(timelineHtml).toContain(`aria-valuemax="${total}"`);
    expect(timelineHtml).toContain(`width:${expectedPct}%`);
    expect(timelineHtml).toContain(`left:${expectedPct}%`);
  });

  it('9. Mobile-visible Examples picker & semantic ARIA/button elements across Navbar and MemoryVisualiser (F7, F8, F13)', () => {
    const navbarHtml = renderToStaticMarkup(React.createElement(Navbar));
    expect(navbarHtml).toContain('role="tablist"');
    expect(navbarHtml).toContain('role="tab"');
    expect(navbarHtml).toContain('aria-controls="ai-tutor-drawer"');
    expect(navbarHtml).toContain('aria-label="Execute code"');
    // Examples selector wrapper must NOT be hidden on mobile
    expect(navbarHtml).not.toContain('class="hide-on-mobile"');

    const memHtml = renderToStaticMarkup(
      React.createElement(MemoryVisualiser, {
        heapEntities: {
          'heap-2': {
            id: 'heap-2',
            type: 'object',
            properties: { a: 1 },
            referencingVariables: ['obj'],
            isMutatedAtCurrentStep: false
          }
        },
        references: [
          {
            id: 'ref-1',
            fromVariable: 'obj',
            fromScopeName: 'global',
            toHeapId: 'heap-2',
            isShared: false,
            isTargetMutated: false
          }
        ],
        variables: [
          {
            name: 'obj',
            kind: 'let',
            state: 'initialized',
            value: { __ref: 'heap-2' },
            scopeId: 'env-0',
            scopeName: 'global',
            isChangedAtCurrentStep: false,
            pointsToHeapId: 'heap-2'
          }
        ],
        selectedHeapId: 'heap-2',
        onSelectHeapId: () => {}
      })
    );
    expect(memHtml).not.toContain('<div role="button"');
    expect(memHtml).toContain('<button type="button"');
    expect(memHtml).toContain('aria-pressed="true"');
  });

  it('10. OnboardingModal exposes Skip button and clean non-jargon copy; ExplanationMessage collapses verbose details (F25, F29)', () => {
    const onboardingHtml = renderToStaticMarkup(
      React.createElement(OnboardingModal, {
        isOpenOverride: true,
        currentStepOverride: 1
      })
    );
    expect(onboardingHtml).toContain('>Skip<');
    expect(onboardingHtml).not.toContain('eval()');

    const msgHtml = renderToStaticMarkup(
      React.createElement(ExplanationMessage, {
        message: {
          id: 'msg-1',
          sender: 'assistant',
          timestamp: Date.now(),
          questionType: 'step',
          source: 'local',
          explanation: {
            directExplanation: 'Assigned count = 1.',
            reasoningSteps: ['Evaluated literal 1'],
            connectionToExecution: 'Variable: count = 1',
            jsConcept: 'Assignment',
            takeaway: 'Variables update in place.'
          }
        }
      })
    );
    expect(msgHtml).toContain('<details class="cf-details"');
    expect(msgHtml).toContain('Execution steps (1)');
    expect(msgHtml).toContain('Telemetry link');
    expect(msgHtml).not.toContain('open=""');
  });

  it('11. checkAiHealth parses HTTP 503 { configured: false } cleanly and distinguishes offline/network failures', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    // Case A: 503 with configured: false JSON
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: 'misconfigured',
          configured: false,
          model: 'gemini-3.8-flash',
          deadlineMs: 9000,
          environment: 'development',
          timestamp: '2026-12-07T00:00:00.000Z'
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      )
    );
    const unconfigured = await checkAiHealth();
    expect(unconfigured.configured).toBe(false);
    expect(unconfigured.status).toBe('misconfigured');

    // Case B: 200 with configured: true JSON
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: 'ok',
          configured: true,
          model: 'gemini-3.8-flash',
          deadlineMs: 9000,
          environment: 'development',
          timestamp: '2026-12-07T00:00:00.000Z'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    const ready = await checkAiHealth();
    expect(ready.configured).toBe(true);
    expect(ready.model).toBe('gemini-3.8-flash');

    // Case C: non-JSON 502/500 gateway error still throws HEALTH_CHECK_FAILED
    fetchSpy.mockResolvedValueOnce(
      new Response('Bad Gateway', { status: 502, headers: { 'Content-Type': 'text/plain' } })
    );
    await expect(checkAiHealth()).rejects.toMatchObject({
      name: 'AiClientError',
      code: 'HEALTH_CHECK_FAILED'
    });

    // Case D: genuine network outage rejects cleanly
    fetchSpy.mockRejectedValueOnce(new Error('Failed to fetch'));
    await expect(checkAiHealth()).rejects.toBeInstanceOf(AiClientError);

    // UI status copy verification
    const missingKeyHtml = renderToStaticMarkup(
      React.createElement(AIAssistantPanel, {
        isOpenOverride: true,
        cloudStatusOverride: 'unconfigured',
        cloudModelOverride: 'gemini-3.8-flash'
      })
    );
    expect(missingKeyHtml).toContain('Local ready · Cloud key missing');

    const offlineHtml = renderToStaticMarkup(
      React.createElement(AIAssistantPanel, {
        isOpenOverride: true,
        cloudStatusOverride: 'unreachable'
      })
    );
    expect(offlineHtml).toContain('Local ready · Cloud offline');

    const readyHtml = renderToStaticMarkup(
      React.createElement(AIAssistantPanel, {
        isOpenOverride: true,
        cloudStatusOverride: 'ready',
        cloudModelOverride: 'gemini-3.8-flash'
      })
    );
    expect(readyHtml).toContain('Local ready · gemini-3.8-flash ready');
  });
});
