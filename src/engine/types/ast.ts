/**
 * CodeFlow — AST & Location Types
 */

export interface SourcePosition {
  line: number;
  column: number;
  index?: number;
}

export interface SourceLocation {
  start: SourcePosition;
  end: SourcePosition;
}

export interface NodeLocation {
  start: SourcePosition;
  end: SourcePosition;
}
