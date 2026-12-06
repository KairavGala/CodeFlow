/**
 * CodeFlow — Pass 3 Visualiser Accuracy, Clarity & Interaction Regression Tests
 *
 * Covers Section 7 regression requirements:
 * 1. Execution Map edge direction, comment/loop node classification, code snippets & missing source fallback (F15)
 * 2. FunctionVisualiser invocation arguments, frame click-to-jump metadata, active/inactive styling & clamped indentation (F17)
 * 3. Multiple independent loops, scoped iteration histories & missing index variables (F18)
 * 4. Scope filtering of synthetic undefined, parent-chain display & built-in global grouping (F19)
 * 5. Heap pointer cross-highlighting, nested click-through navigation & Inspect deduplicated headers (F20, F21)
 * 6. Scroll affordances on clipped visual histories & TDZ / Shared aliasing tooltips
 */

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { createExecutionSession } from '../../src/engine/index.js';
import { adaptExecutionVisualState } from '../../src/visualisation/index.js';
import { extractBuiltinHeapOwners } from '../../src/utils/formatTelemetry.js';
import { ExecutionMap } from '../../src/components/studio/ExecutionMap.js';
import { FunctionVisualiser } from '../../src/components/studio/FunctionVisualiser.js';
import { LoopVisualiser } from '../../src/components/studio/LoopVisualiser.js';
import { DecisionVisualiser } from '../../src/components/studio/DecisionVisualiser.js';
import { MemoryVisualiser } from '../../src/components/studio/MemoryVisualiser.js';
import { ScopePanel } from '../../src/components/panels/ScopePanel.js';
import { HeapPanel } from '../../src/components/panels/HeapPanel.js';
import { CallStackPanel } from '../../src/components/panels/CallStackPanel.js';

describe('Impeccable Pass 3 Visualiser Accuracy & Interaction Suite', () => {
  it('1. Classifies for-loop lines as loop, ignores comments, provides snippets & generates directional edges (F15)', () => {
    const code = [
      '// function decoy comment that must not classify as function',
      'let total = 0;',
      'for (let i = 0; i < 2; i++) {',
      '  total = total + i;',
      '}',
      'if (total > 0) {',
      '  console.log(total);',
      '}'
    ].join('\n');

    const session = createExecutionSession(code);
    const finalState = adaptExecutionVisualState(session, session.totalSteps - 1);

    const forNode = finalState.executionMap.nodes.find((n) => n.line === 3);
    expect(forNode).toBeDefined();
    expect(forNode?.category).toBe('loop');
    expect(forNode?.codeSnippet).toContain('for (let i = 0; i < 2; i++)');

    // Edge direction includes loop_back and branch_true
    expect(finalState.executionMap.edges.some((e) => e.type === 'loop_back')).toBe(true);
    expect(finalState.executionMap.edges.some((e) => e.type === 'branch_true')).toBe(true);

    const mapHtml = renderToStaticMarkup(
      React.createElement(ExecutionMap, {
        map: finalState.executionMap,
        onJumpToStep: () => {}
      })
    );
    expect(mapHtml).toContain('aria-label="Directional execution flow graph"');
    expect(mapHtml).toContain('loop back');
    expect(mapHtml).toContain('true branch');
    expect(mapHtml).toContain('for (let i = 0; i &lt; 2; i++)');

    // Graceful missing source fallback without fabrication
    const missingSnippetHtml = renderToStaticMarkup(
      React.createElement(ExecutionMap, {
        map: {
          nodes: [
            {
              id: 'map-node-1',
              line: 1,
              label: 'L1',
              category: 'variable',
              state: 'completed',
              executionCount: 1,
              isCurrent: true,
              stepIndices: [0]
            }
          ],
          edges: [],
          currentNodeId: 'map-node-1'
        }
      })
    );
    expect(missingSnippetHtml).toContain('Source snippet unavailable');
  });

  it('2. Captures real invocation arguments, frame navigation stepIndex & clamps deep recursion indentation (F17)', () => {
    const recCode = [
      'function factorial(n) {',
      '  if (n <= 1) return 1;',
      '  return n * factorial(n - 1);',
      '}',
      'factorial(3);'
    ].join('\n');

    const session = createExecutionSession(recCode);
    const peakStep = session.timeline.findIndex(
      (e, idx) => idx > 0 && e.type === 'function_call' && (session.getSnapshot(idx)?.callStack?.length ?? 0) >= 3
    );
    expect(peakStep).toBeGreaterThan(-1);

    const visualState = adaptExecutionVisualState(session, peakStep);
    expect(visualState.callStack.length).toBeGreaterThanOrEqual(3);
    // Top frame is factorial(1), caller below is factorial(2), base is factorial(3)
    const topFrame = visualState.callStack[visualState.callStack.length - 1];
    const outerFrame = visualState.callStack[0];
    expect(topFrame.argumentsList).toEqual([1]);
    expect(outerFrame.argumentsList).toEqual([3]);
    expect(typeof topFrame.stepIndex).toBe('number');
    expect(typeof outerFrame.stepIndex).toBe('number');

    // Verify FunctionVisualiser distinguishes Active vs Waiting caller, renders args & clamps deep indentation
    const deepTree = Array.from({ length: 10 }, (_, d) => ({
      id: `node-${d}`,
      parentId: d > 0 ? `node-${d - 1}` : null,
      functionName: 'recurse',
      depth: d,
      args: [d],
      status: d === 9 ? ('active' as const) : ('completed' as const),
      stepIndex: d
    }));

    const fnHtml = renderToStaticMarkup(
      React.createElement(FunctionVisualiser, {
        callStack: visualState.callStack,
        activeFunction: visualState.activeFunction,
        recursionTree: deepTree,
        isRecursive: true,
        onJumpToStep: () => {}
      })
    );

    expect(fnHtml).toContain('factorial(1)');
    expect(fnHtml).toContain('Args: (1)');
    expect(fnHtml).toContain('Active');
    expect(fnHtml).toContain('Waiting caller');
    // Depth 9 clamped cleanly to max 6 * 14 = 84px instead of 9 * 16 = 144px
    expect(fnHtml).toContain('margin-left:84px');
    expect(fnHtml).not.toContain('margin-left:126px');
    expect(fnHtml).toContain('Scrollable tree (visual indent capped at depth 6)');
  });

  it('3. Tracks multiple independent loops scoped to their own line & avoids fabricating missing index variables (F18)', () => {
    const multiLoopCode = [
      'let sum = 0;',
      'for (let a = 0; a < 2; a++) {',
      '  sum = sum + a;',
      '}',
      'let countdown = 3;',
      'while (countdown > 0) {',
      '  countdown = countdown - 1;',
      '}'
    ].join('\n');

    const session = createExecutionSession(multiLoopCode);
    const finalState = adaptExecutionVisualState(session, session.totalSteps - 1);

    expect(finalState.loops?.length).toBe(2);
    const firstLoop = finalState.loops![0];
    const secondLoop = finalState.loops![1];

    expect(firstLoop.line).toBe(2);
    expect(firstLoop.loopType).toBe('for');
    expect(firstLoop.totalIterationsSoFar).toBe(2);
    expect(firstLoop.iterationHistory.every((h) => h.line === 2)).toBe(true);
    expect(firstLoop.indexVariable?.name).toBe('a');

    expect(secondLoop.line).toBe(6);
    expect(secondLoop.loopType).toBe('while');
    expect(secondLoop.totalIterationsSoFar).toBe(3);
    expect(secondLoop.iterationHistory.every((h) => h.line === 6)).toBe(true);
    expect(secondLoop.indexVariable?.name).toBe('countdown');

    const loopHtml = renderToStaticMarkup(
      React.createElement(LoopVisualiser, {
        loop: finalState.loop,
        loops: finalState.loops,
        onJumpToStep: () => {}
      })
    );
    expect(loopHtml).toContain('Detected loops (2):');
    expect(loopHtml).toContain('For L2');
    expect(loopHtml).toContain('While L6');
    expect(loopHtml).toContain('Recorded iterations for L6 (3)');

    // When indexVariable is undefined and 7+ iterations exist, show scroll affordance and never invent `i = 0`
    const longHtml = renderToStaticMarkup(
      React.createElement(LoopVisualiser, {
        loop: {
          loopType: 'while',
          line: 10,
          currentIteration: 8,
          totalIterationsSoFar: 8,
          stage: 'body',
          conditionText: 'keepGoing',
          conditionResult: true,
          isTerminated: false,
          iterationHistory: Array.from({ length: 8 }, (_, idx) => ({
            iteration: idx + 1,
            stepIndex: idx + 1,
            line: 10
          }))
        }
      })
    );
    expect(longHtml).toContain('No single index variable tracked');
    expect(longHtml).toContain('Scroll list to inspect all cycles');
  });

  it('4. ScopePanel filters synthetic undefined, groups built-ins, displays parent links & TDZ tooltip (F19)', () => {
    const scopeCode = [
      'let outerVal = 42;',
      'function innerFn(paramVal) {',
      '  let localVal = paramVal + outerVal;',
      '  {',
      '    let tdzLater = 5;',
      '    console.log(localVal + tdzLater);',
      '  }',
      '}',
      'innerFn(8);'
    ].join('\n');

    const session = createExecutionSession(scopeCode);
    const consoleStep = session.timeline.findIndex((e) => e.type === 'console_output');
    expect(consoleStep).toBeGreaterThan(-1);
    const snapshot = session.getSnapshot(consoleStep)!;

    const scopeHtml = renderToStaticMarkup(
      React.createElement(ScopePanel, {
        snapshotOverride: snapshot,
        selectedHeapIdOverride: null
      })
    );

    // Must not clutter global scope with built-in `const undefined`
    expect(scopeHtml).not.toContain('>undefined</span></div>');
    expect(scopeHtml).toContain('Built-in globals (1)');
    expect(scopeHtml).toContain('← global');
    expect(scopeHtml).toContain('outerVal');
    expect(scopeHtml).toContain('localVal');

    // Verify TDZ tooltip on uninitialized binding
    const tdzStep = session.timeline.findIndex((e) => e.type === 'variable_declare' && e.variable === 'tdzLater');
    expect(tdzStep).toBeGreaterThan(-1);
    const tdzSnapshot = session.getSnapshot(tdzStep)!;
    const tdzHtml = renderToStaticMarkup(
      React.createElement(ScopePanel, { snapshotOverride: tdzSnapshot })
    );
    expect(tdzHtml).toContain('Temporal Dead Zone (TDZ)');
    expect(tdzHtml).toContain('TDZ / Uninitialized');
  });

  it('5. Cross-highlights selected heap pointers, separates built-ins & supports hideHeader in Inspect tabs (F19, F20, F21)', () => {
    const heapCode = [
      'let child = { label: "leaf" };',
      'let parent = { nested: child };',
      'let alias = parent;',
      'console.log(alias.nested.label);'
    ].join('\n');

    const session = createExecutionSession(heapCode);
    const finalStep = session.totalSteps - 1;
    const snapshot = session.getSnapshot(finalStep)!;
    const visualState = adaptExecutionVisualState(session, finalStep);
    const builtinOwners = extractBuiltinHeapOwners(snapshot, visualState.variables);

    const parentRef = visualState.variables.find((v) => v.name === 'parent')?.pointsToHeapId ?? null;
    expect(parentRef).toBeTruthy();

    // Real scope name populated on references instead of hardcoded 'scope'
    expect(visualState.references.some((r) => r.fromScopeName === 'global')).toBe(true);

    // MemoryVisualiser groups user allocations separately from built-in console object
    const memHtml = renderToStaticMarkup(
      React.createElement(MemoryVisualiser, {
        heapEntities: visualState.heapEntities,
        references: visualState.references,
        variables: visualState.variables,
        selectedHeapId: parentRef,
        onSelectHeapId: () => {},
        builtinOwners
      })
    );
    expect(memHtml).toContain('User heap allocations');
    expect(memHtml).toContain('Built-in runtime objects (1)');
    expect(memHtml).toContain('aria-pressed="true"');
    expect(memHtml).toContain('Multiple variables reference this exact heap address');
    expect(memHtml).toContain(`id="memory-heap-${parentRef}"`);

    // HeapPanel separates user vs built-in objects and cross-highlights nested pointer pills
    const heapHtml = renderToStaticMarkup(
      React.createElement(HeapPanel, {
        snapshotOverride: snapshot,
        selectedHeapIdOverride: parentRef
      })
    );
    expect(heapHtml).toContain('User-created allocations');
    expect(heapHtml).toContain('Built-in runtime objects (1)');
    expect(heapHtml).toContain(`id="heap-entity-${parentRef}"`);

    // Redundant header omission in Single Tab mode works across all 3 Inspect panels
    expect(renderToStaticMarkup(React.createElement(ScopePanel, { hideHeader: true, snapshotOverride: snapshot }))).not.toContain('Variables &amp; scopes');
    expect(renderToStaticMarkup(React.createElement(HeapPanel, { hideHeader: true, snapshotOverride: snapshot }))).not.toContain('Heap memory');
    expect(renderToStaticMarkup(React.createElement(CallStackPanel, { hideHeader: true }))).not.toContain('Call stack');
  });

  it('6. DecisionVisualiser renders scroll affordance when decision history exceeds 4 entries without error-rose falsy text', () => {
    const decHtml = renderToStaticMarkup(
      React.createElement(DecisionVisualiser, {
        decision: {
          conditionText: 'x > 5',
          evaluatedValue: false,
          activeBranch: 'false',
          line: 4,
          stepIndex: 9,
          description: 'Condition false',
          isCurrent: true
        },
        history: Array.from({ length: 5 }, (_, i) => ({
          conditionText: `x > ${i}`,
          evaluatedValue: i % 2 === 0,
          activeBranch: i % 2 === 0 ? ('true' as const) : ('false' as const),
          line: 4,
          stepIndex: i + 1,
          description: `Check ${i}`,
          isCurrent: i === 4
        }))
      })
    );
    expect(decHtml).toContain('Decision history (5)');
    expect(decHtml).toContain('Scroll list to inspect earlier decisions');
    expect(decHtml).not.toContain('var(--accent-rose)');
  });
});
