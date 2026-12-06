/**
 * CodeFlow — Presentation Layer & Telemetry Formatting Regression Tests
 *
 * Verifies pure presentation-layer fixes without altering engine structures:
 * - Translating internal serialized heap references (`{"__ref":"heap-2"}`) to `@heap-2`
 * - Resolving built-in global heap owners (`console` -> `heap-1`) for MemoryVisualiser
 * - Rendering MemoryVisualiser with readable built-in context and @heap references
 * - Preserving all Navbar tabs/controls, data-testids, and signature coordinate formats
 */

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { createExecutionSession } from '../../src/engine/index.js';
import { adaptExecutionVisualState } from '../../src/visualisation/index.js';
import {
  formatTelemetryText,
  formatRuntimeValue,
  extractBuiltinHeapOwners,
  formatStepCoord
} from '../../src/utils/formatTelemetry.js';
import { generateLocalExplanation } from '../../src/services/localExplanationService.js';
import { MemoryVisualiser } from '../../src/components/studio/MemoryVisualiser.js';
import { Navbar } from '../../src/components/navigation/Navbar.js';
import { OnboardingModal } from '../../src/components/common/OnboardingModal.js';
import { ExplanationMessage } from '../../src/components/assistant/ExplanationMessage.js';

describe('Presentation-Layer Telemetry Formatting & UI Regression', () => {
  it('formats serialized {"__ref":"heap-id"} strings into readable @heap-id references', () => {
    expect(
      formatTelemetryText('Initialized variable \'original\' with value {"__ref":"heap-2"}.')
    ).toBe("Initialized variable 'original' with value @heap-2.");

    expect(
      formatTelemetryText('Updated property \'child\' on [heap-2] to { "__ref": "heap-3" }.')
    ).toBe("Updated property 'child' on [heap-2] to @heap-3.");

    expect(formatTelemetryText('Plain execution message')).toBe('Plain execution message');
    expect(formatTelemetryText(null)).toBe('');
  });

  it('formats nested runtime values containing __ref objects into @heap references', () => {
    expect(formatRuntimeValue({ __ref: 'heap-2' })).toBe('@heap-2');
    expect(formatRuntimeValue([{ __ref: 'heap-2' }, 42, 'ok'])).toBe('[@heap-2, 42, "ok"]');
    expect(formatRuntimeValue({ user: { __ref: 'heap-4' }, count: 1 })).toBe('{ user: @heap-4, count: 1 }');
    expect(formatRuntimeValue(undefined)).toBe('undefined');
    expect(formatRuntimeValue(null)).toBe('null');
  });

  it('extracts built-in console ownership for heap-1 without modifying VisualStateAdapter variables', () => {
    const code = `
      let original = { title: "Draft", views: 0 };
      let copy = original;
      copy.views = 150;
    `;
    const session = createExecutionSession(code);
    const snapshot = session.getSnapshot(session.totalSteps - 1);
    const visualState = adaptExecutionVisualState(session, session.totalSteps - 1);

    // VisualStateAdapter continues filtering console from user variables
    expect(visualState.variables.some((v) => v.name === 'console')).toBe(false);

    // Presentation helper recovers built-in console ownership cleanly from snapshot environments
    const builtinOwners = extractBuiltinHeapOwners(snapshot, visualState.variables);
    expect(builtinOwners['heap-1']).toEqual(['console']);
    // User-referenced heap-2 should NOT appear in builtinOwners
    expect(builtinOwners['heap-2']).toBeUndefined();
  });

  it('renders MemoryVisualiser with understandable console ownership and @heap references', () => {
    const code = `
      let original = { title: "Draft", views: 0 };
      let nested = [original];
    `;
    const session = createExecutionSession(code);
    const stepIndex = session.totalSteps - 1;
    const snapshot = session.getSnapshot(stepIndex);
    const visualState = adaptExecutionVisualState(session, stepIndex);
    const builtinOwners = extractBuiltinHeapOwners(snapshot, visualState.variables);

    const html = renderToStaticMarkup(
      React.createElement(MemoryVisualiser, {
        heapEntities: visualState.heapEntities,
        references: visualState.references,
        variables: visualState.variables,
        selectedHeapId: null,
        onSelectHeapId: () => {},
        builtinOwners
      })
    );

    expect(html).toContain('@heap-1');
    expect(html).toContain('Built-in: console');
    expect(html).toContain('Built-in runtime console host object');
    expect(html).toContain('[0]');
    expect(html).toContain('@heap-2');
    expect(html).not.toContain('__ref');
  });

  it('formats heap references cleanly in localExplanationService responses', () => {
    const code = `let original = { title: "Draft" };`;
    const session = createExecutionSession(code);
    const initStep = session.timeline.findIndex((e) => e.type === 'variable_init' && e.variable === 'original');
    expect(initStep).toBeGreaterThan(-1);

    const explanation = generateLocalExplanation('variable', undefined, {
      sourceCode: code,
      session,
      currentStep: initStep,
      totalSteps: session.totalSteps,
      currentEvent: session.getEvent(initStep),
      currentSnapshot: session.getSnapshot(initStep)
    });

    expect(explanation.directExplanation).toContain('@heap-');
    expect(explanation.directExplanation).not.toContain('__ref');
    expect(explanation.connectionToExecution).toContain('@heap-');
  });

  it('formats signature line/step coordinate chips cleanly', () => {
    expect(formatStepCoord(2, 4, 11)).toBe('L2 · 5/11');
    expect(formatStepCoord(null, 0, 11)).toBe('1/11');
    expect(formatStepCoord(null, 0, 0)).toBe('0/0');
  });

  it('renders Navbar preserving all views, actions, and accessibility labels without emoji slop', () => {
    const html = renderToStaticMarkup(React.createElement(Navbar));

    expect(html).toContain('CodeFlow');
    expect(html).toContain('Code');
    expect(html).toContain('Visualise');
    expect(html).toContain('Inspect');
    expect(html).toContain('Console');
    expect(html).toContain('Execute');
    expect(html).toContain('Reset');
    expect(html).toContain('AI Tutor');
    expect(html).toContain('aria-label="Keyboard Shortcuts"');
    expect(html).toContain('aria-label="Feature Walkthrough"');
    expect(html).not.toContain('v0.4.0');
  });

  it('renders OnboardingModal and ExplanationMessage with sentence-case labels and no emoji slop', () => {
    const onboardingHtml = renderToStaticMarkup(React.createElement(OnboardingModal));
    expect(onboardingHtml).toContain('Walkthrough · Step 1 of 6');
    expect(onboardingHtml).toContain('Write or load code');
    expect(onboardingHtml).not.toContain('Pro-tip:');

    const msgHtml = renderToStaticMarkup(
      React.createElement(ExplanationMessage, {
        message: {
          id: 'msg-test',
          sender: 'assistant',
          timestamp: Date.now(),
          questionType: 'variable',
          source: 'local',
          stepContext: { step: 4, line: 2 },
          explanation: {
            directExplanation: 'Initialized original with {"__ref":"heap-2"}.',
            reasoningSteps: ['Allocated @heap-2'],
            connectionToExecution: 'Variable: original = {"__ref":"heap-2"}',
            jsConcept: 'Object References',
            takeaway: 'Variables hold heap pointers.'
          }
        }
      })
    );

    expect(msgHtml).toContain('data-testid="tutor-badge-local"');
    expect(msgHtml).toContain('Offline');
    expect(msgHtml).toContain('L2 · Step 5');
    expect(msgHtml).toContain('Initialized original with @heap-2.');
    expect(msgHtml).toContain('Variable: original = @heap-2');
    expect(msgHtml).not.toContain('__ref');
    expect(msgHtml).not.toContain('⚡');
    expect(msgHtml).not.toContain('✨');
    expect(msgHtml).not.toContain('💡');
  });
});
