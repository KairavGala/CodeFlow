/**
 * CodeFlow — Canonical Semantic Colour System (F1)
 *
 * Single source of truth for execution-concept colours across the workspace:
 * - Cyan (`variable`): Variables, scope bindings, active execution cursor
 * - Purple (`function`): Functions, call stack, lexical scopes
 * - Amber (`heap` / `loop`): Heap allocations, object mutations, iteration state
 * - Emerald (`console` / `success`): Console output, taken branch, valid execution
 * - Rose (`error`): Runtime errors, syntax errors, TDZ/uninitialized states
 * - Neutral (`control`): General control-flow / condition statements
 */

export type SemanticRole =
  | 'variable'
  | 'function'
  | 'heap'
  | 'loop'
  | 'console'
  | 'error'
  | 'control';

export interface SemanticToken {
  dot: string;
  text: string;
  cssVar: string;
  border: string;
  bg: string;
  badgeClass: string;
  label: string;
}

export const SEMANTIC_TOKENS: Record<SemanticRole, SemanticToken> = {
  variable: {
    dot: '#38bdf8',
    text: '#7dd3fc',
    cssVar: 'var(--accent-cyan)',
    border: 'rgba(56, 189, 248, 0.25)',
    bg: 'rgba(56, 189, 248, 0.06)',
    badgeClass: 'badge badge-cyan',
    label: 'Variable'
  },
  function: {
    dot: '#a78bfa',
    text: '#c4b5fd',
    cssVar: 'var(--accent-purple)',
    border: 'rgba(167, 139, 250, 0.25)',
    bg: 'rgba(167, 139, 250, 0.06)',
    badgeClass: 'badge badge-purple',
    label: 'Function'
  },
  heap: {
    dot: '#e5a93b',
    text: '#f3c669',
    cssVar: 'var(--accent-amber)',
    border: 'rgba(229, 169, 59, 0.25)',
    bg: 'rgba(229, 169, 59, 0.06)',
    badgeClass: 'badge badge-amber',
    label: 'Heap'
  },
  loop: {
    dot: '#e5a93b',
    text: '#f3c669',
    cssVar: 'var(--accent-amber)',
    border: 'rgba(229, 169, 59, 0.25)',
    bg: 'rgba(229, 169, 59, 0.06)',
    badgeClass: 'badge badge-amber',
    label: 'Loop'
  },
  console: {
    dot: '#4cc38a',
    text: '#6ee7b7',
    cssVar: 'var(--accent-emerald)',
    border: 'rgba(76, 195, 138, 0.25)',
    bg: 'rgba(76, 195, 138, 0.06)',
    badgeClass: 'badge badge-emerald',
    label: 'Output'
  },
  error: {
    dot: '#e5484d',
    text: '#f8898c',
    cssVar: 'var(--accent-rose)',
    border: 'rgba(229, 72, 77, 0.35)',
    bg: 'rgba(229, 72, 77, 0.08)',
    badgeClass: 'badge badge-rose',
    label: 'Error'
  },
  control: {
    dot: '#a1a1a6',
    text: '#d4d4d8',
    cssVar: 'var(--text-secondary)',
    border: 'rgba(237, 237, 237, 0.16)',
    bg: 'rgba(237, 237, 237, 0.04)',
    badgeClass: 'badge badge-neutral',
    label: 'Control'
  }
};

export function getSemanticTokenForEventType(eventType: string): SemanticToken | null {
  switch (eventType) {
    case 'variable_declare':
    case 'variable_init':
    case 'variable_reassign':
      return SEMANTIC_TOKENS.variable;
    case 'function_call':
    case 'function_return':
    case 'scope_enter':
    case 'scope_exit':
      return SEMANTIC_TOKENS.function;
    case 'heap_allocate':
    case 'property_change':
    case 'element_change':
      return SEMANTIC_TOKENS.heap;
    case 'console_output':
      return SEMANTIC_TOKENS.console;
    case 'runtime_error':
      return SEMANTIC_TOKENS.error;
    case 'loop_iteration':
    case 'loop_enter':
    case 'loop_exit':
      return SEMANTIC_TOKENS.loop;
    case 'condition_evaluate':
    case 'branch_enter':
      return SEMANTIC_TOKENS.control;
    default:
      return null;
  }
}

export function getEventSemanticDotColor(eventType: string): string {
  return getSemanticTokenForEventType(eventType)?.dot ?? '#85858b';
}
