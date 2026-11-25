/**
 * CodeFlow — Error Types & Serialization Contracts
 */

import { SourcePosition } from './ast.js';

export type ErrorCategory =
  | 'SYNTAX'
  | 'UNSUPPORTED'
  | 'RUNTIME_REFERENCE'
  | 'RUNTIME_TYPE'
  | 'RUNTIME_RANGE'
  | 'RUNTIME_GENERAL'
  | 'RESOURCE_LIMIT';

export interface SerializableError {
  name: string;
  category: ErrorCategory;
  message: string;
  location: SourcePosition | null;
  range?: [number, number] | null;
  stackSnippet?: string;
}
