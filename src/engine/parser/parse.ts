/**
 * CodeFlow — Parser Subsystem
 * 
 * Invokes @babel/parser to produce an ESTree/Babel AST with full source locations.
 * Validates the AST against the educational JavaScript subset before execution.
 */

import { parse as babelParse } from '@babel/parser';
import { ParserError, ResourceLimitError } from '../errors/InterpreterError.js';
import { validateAst } from './validator.js';
import { ResourceLimits } from '../types/options.js';

export interface ParseResult {
  ast: any;
  source: string;
}

export function parseProgram(
  source: string,
  limits?: Partial<ResourceLimits>
): ParseResult {
  const maxSourceLength = limits?.maxSourceLength ?? 50000;

  if (source.length > maxSourceLength) {
    throw new ResourceLimitError(
      'maxSourceLength',
      maxSourceLength,
      `Source code length (${source.length}) exceeds maximum allowable size.`
    );
  }

  let ast: any;
  try {
    ast = babelParse(source, {
      sourceType: 'script',
      locations: true,
      ranges: true,
      errorRecovery: false,
      plugins: []
    });
  } catch (err: any) {
    const loc = err.loc
      ? {
          line: err.loc.line,
          column: err.loc.column,
          index: err.pos
        }
      : null;
    const range: [number, number] | null = (err.pos !== undefined)
      ? [err.pos, err.pos + 1]
      : null;

    // Clean up Babel's prefix (e.g., "unknown: SyntaxError: Unexpected token (1:5)")
    const cleanMessage = String(err.message || 'Syntax error')
      .replace(/^[a-zA-Z0-9_\-\.]+:\s*/, '')
      .replace(/\s*\(\d+:\d+\)$/, '');

    throw new ParserError(cleanMessage, loc, range);
  }

  // Validate AST nodes against supported subset
  validateAst(ast);

  return { ast, source };
}
