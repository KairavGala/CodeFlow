/**
 * CodeFlow — Lexical Environment Types
 * 
 * Defines variable bindings, TDZ (Temporal Dead Zone) states,
 * and scope hierarchy representation.
 */

import { RuntimeValue } from './values.js';

export type BindingKind = 'let' | 'const' | 'var';

export type BindingState = 'uninitialized' | 'initialized';

export interface Binding {
  name: string;
  kind: BindingKind;
  state: BindingState;
  value: RuntimeValue;
  isConstant: boolean;
}

export type ScopeType = 'global' | 'function' | 'block';

export interface EnvironmentSnapshotEntry {
  id: string;
  name: string;
  type: ScopeType;
  parentId: string | null;
  bindings: Record<string, {
    kind: BindingKind;
    state: BindingState;
    value: any;
  }>;
}
