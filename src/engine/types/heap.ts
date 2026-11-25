/**
 * CodeFlow — Heap & Memory Types
 * 
 * Simulated heap memory representation.
 * Models dual-space architecture where complex objects reside in heap memory
 * and are referenced by unique heap identifiers (e.g., "heap-1").
 */

import { RuntimeValue } from './values.js';

export interface HeapObject {
  id: string;
  type: 'object';
  properties: Map<string, RuntimeValue>;
  version?: number;
}

export interface HeapArray {
  id: string;
  type: 'array';
  elements: RuntimeValue[];
  properties: Map<string, RuntimeValue>; // e.g. length
  version?: number;
}

export type HeapEntity = HeapObject | HeapArray;

export interface HeapSnapshotEntry {
  id: string;
  type: 'object' | 'array';
  value: Record<string, any> | any[];
}
