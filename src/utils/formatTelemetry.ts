/**
 * CodeFlow — Presentation-Layer Telemetry Formatting Helpers
 *
 * Pure formatting utilities for UI display without modifying AST engine
 * or execution telemetry structures.
 */

import { ExecutionSnapshot } from '../engine/types/snapshot.js';

const HEAP_REF_JSON_REGEX = /\{\s*"__ref"\s*:\s*"([^"]+)"\s*\}/g;

/**
 * Replaces internal serialized heap reference objects like `{"__ref":"heap-2"}`
 * inside event descriptions or summaries with readable `@heap-2` notation.
 */
export function formatTelemetryText(text: string | null | undefined): string {
  if (!text) return '';
  return text.replace(HEAP_REF_JSON_REGEX, (_match, heapId: string) => `@${heapId}`);
}

/**
 * Formats an arbitrary runtime value for clean human-readable display,
 * translating `{ __ref: "heap-id" }` pointers into `@heap-id` references.
 */
export function formatRuntimeValue(value: any, depth = 0): string {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);

  if (typeof value === 'object') {
    if (typeof value.__ref === 'string') {
      return `@${value.__ref}`;
    }
    if (depth > 2) return '[Object]';
    if (Array.isArray(value)) {
      const items = value.slice(0, 6).map((item) => formatRuntimeValue(item, depth + 1));
      const suffix = value.length > 6 ? `, … +${value.length - 6}` : '';
      return `[${items.join(', ')}${suffix}]`;
    }
    try {
      const entries = Object.entries(value).slice(0, 5);
      if (entries.length === 0) return '{}';
      const formatted = entries.map(([k, v]) => `${k}: ${formatRuntimeValue(v, depth + 1)}`);
      const suffix = Object.keys(value).length > 5 ? ', …' : '';
      return `{ ${formatted.join(', ')}${suffix} }`;
    } catch {
      return '[Object]';
    }
  }

  return String(value);
}

/**
 * Extracts ownership labels for heap entities referenced by built-in global bindings
 * (such as `console`) that are omitted from user variable lists in VisualState.
 */
export function extractBuiltinHeapOwners(
  snapshot: ExecutionSnapshot | null | undefined,
  userVariables: Array<{ name: string }> = []
): Record<string, string[]> {
  const owners: Record<string, string[]> = {};
  if (!snapshot?.environments) return owners;

  const userVarNames = new Set(userVariables.map((v) => v.name));

  for (const env of Object.values(snapshot.environments)) {
    if (!env?.bindings) continue;
    for (const [bindingName, binding] of Object.entries(env.bindings)) {
      if (userVarNames.has(bindingName)) continue;
      const val = binding?.value;
      if (val && typeof val === 'object' && typeof val.__ref === 'string') {
        const heapId = val.__ref;
        if (!owners[heapId]) {
          owners[heapId] = [];
        }
        if (!owners[heapId].includes(bindingName)) {
          owners[heapId].push(bindingName);
        }
      }
    }
  }

  return owners;
}

/**
 * Formats our signature line/step coordinate readout (e.g., `L2 · 5/11`).
 */
export function formatStepCoord(
  line: number | null | undefined,
  stepIndex: number,
  totalSteps: number
): string {
  const stepPart = totalSteps > 0 ? `${stepIndex + 1}/${totalSteps}` : '0/0';
  return line && line > 0 ? `L${line} · ${stepPart}` : stepPart;
}
