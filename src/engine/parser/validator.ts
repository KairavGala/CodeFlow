/**
 * CodeFlow — AST Validator
 * 
 * Statically inspects the parsed AST to verify that every node belongs
 * to the supported educational JavaScript subset.
 * 
 * Rejects unsupported language constructs before execution with exact
 * source line/column locations and informative educational messages.
 */

import { UnsupportedSyntaxError } from '../errors/InterpreterError.js';
import { SourcePosition } from '../types/ast.js';

function extractLocation(node: any): { location: SourcePosition | null; range: [number, number] | null } {
  const loc = node.loc
    ? {
        line: node.loc.start.line,
        column: node.loc.start.column,
        index: node.start
      }
    : null;
  const range: [number, number] | null = (node.start !== undefined && node.end !== undefined)
    ? [node.start, node.end]
    : null;
  return { location: loc, range };
}

const SUPPORTED_NODES = new Set([
  'File',
  'Program',
  'BlockStatement',
  'EmptyStatement',
  'ExpressionStatement',
  'VariableDeclaration',
  'VariableDeclarator',
  'FunctionDeclaration',
  'FunctionExpression',
  'ReturnStatement',
  'IfStatement',
  'WhileStatement',
  'ForStatement',
  'BreakStatement',
  'ContinueStatement',
  'Identifier',
  'NumericLiteral',
  'StringLiteral',
  'BooleanLiteral',
  'NullLiteral',
  'ArrayExpression',
  'ObjectExpression',
  'ObjectProperty',
  'BinaryExpression',
  'LogicalExpression',
  'UnaryExpression',
  'UpdateExpression',
  'AssignmentExpression',
  'ConditionalExpression',
  'MemberExpression',
  'CallExpression',
  'ParenthesizedExpression',
  'CommentLine',
  'CommentBlock',
  'InterpreterDirective'
]);

const UNSUPPORTED_NODE_MESSAGES: Record<string, string> = {
  ClassDeclaration: 'Classes are not supported in this milestone.',
  ClassExpression: 'Class expressions are not supported in this milestone.',
  AwaitExpression: 'async/await is not supported. CodeFlow executes synchronously.',
  YieldExpression: 'Generators (yield) are not supported.',
  TryStatement: 'try/catch statements are not supported in this milestone.',
  ThrowStatement: 'throw statements are not supported in this milestone.',
  SwitchStatement: 'switch statements are not supported; use if/else if chains.',
  DoWhileStatement: 'do/while loops are not supported; use while or for loops.',
  ForInStatement: 'for..in loops are not supported; use traditional index-based for loops.',
  ForOfStatement: 'for..of loops are not supported; use traditional index-based for loops.',
  ArrowFunctionExpression: 'Arrow functions are not supported; use function declarations or function expressions.',
  ImportDeclaration: 'ES module import statements are not supported.',
  ExportNamedDeclaration: 'ES module export statements are not supported.',
  ExportDefaultDeclaration: 'ES module export statements are not supported.',
  ExportAllDeclaration: 'ES module export statements are not supported.',
  WithStatement: 'with statements are forbidden in JavaScript strict mode.',
  DebuggerStatement: 'debugger statements are not supported.',
  LabeledStatement: 'Labeled statements are not supported.',
  SpreadElement: 'Spread operator (...) is not supported in this milestone.',
  RestElement: 'Rest parameters (...) are not supported in this milestone.',
  TemplateLiteral: 'Template literals (`${...}`) are not supported; use string concatenation (+).',
  TaggedTemplateExpression: 'Tagged template literals are not supported.',
  ObjectMethod: 'Object methods are not supported; assign a function expression to an object property.',
  ClassMethod: 'Class methods are not supported.',
  AssignmentPattern: 'Default parameter values are not supported in this milestone.',
  ArrayPattern: 'Array destructuring is not supported in this milestone.',
  ObjectPattern: 'Object destructuring is not supported in this milestone.',
  Super: 'super keyword is not supported.',
  ThisExpression: "'this' context is not supported in this milestone.",
  NewExpression: "'new' operator is not supported; object instances are not supported yet.",
  SequenceExpression: 'Comma operator sequences (expr1, expr2) are not supported.'
};

export function validateAst(node: any): void {
  if (!node || typeof node !== 'object') {
    return;
  }

  const type = node.type;

  if (type) {
    if (UNSUPPORTED_NODE_MESSAGES[type]) {
      const { location, range } = extractLocation(node);
      throw new UnsupportedSyntaxError(type, UNSUPPORTED_NODE_MESSAGES[type], location, range);
    }

    if (!SUPPORTED_NODES.has(type)) {
      const { location, range } = extractLocation(node);
      throw new UnsupportedSyntaxError(
        type,
        `Construct '${type}' is not supported in the educational JavaScript subset.`,
        location,
        range
      );
    }

    // Additional semantic checks on supported nodes
    if (type === 'FunctionDeclaration' || type === 'FunctionExpression') {
      if (node.async) {
        const { location, range } = extractLocation(node);
        throw new UnsupportedSyntaxError(
          'AsyncFunction',
          'async/await is not supported. CodeFlow executes synchronously.',
          location,
          range
        );
      }
      if (node.generator) {
        const { location, range } = extractLocation(node);
        throw new UnsupportedSyntaxError('GeneratorFunction', 'Generators (yield) are not supported.', location, range);
      }
      // Check parameters: only plain identifiers allowed
      for (const param of node.params) {
        if (param.type !== 'Identifier') {
          const { location, range } = extractLocation(param);
          throw new UnsupportedSyntaxError(
            param.type,
            'Complex function parameters (patterns/defaults/rest) are not supported; use plain identifiers.',
            location,
            range
          );
        }
      }
    }

    if (type === 'ForStatement') {
      // Validate for statement init: can be VariableDeclaration, Expression, or null
      if (node.init && node.init.type !== 'VariableDeclaration' && !SUPPORTED_NODES.has(node.init.type)) {
        const { location, range } = extractLocation(node.init);
        throw new UnsupportedSyntaxError(
          node.init.type,
          `Unsupported loop initializer '${node.init.type}'.`,
          location,
          range
        );
      }
    }

    if (type === 'ObjectProperty') {
      if (node.method) {
        const { location, range } = extractLocation(node);
        throw new UnsupportedSyntaxError(
          'ObjectMethod',
          'Object method syntax is not supported; assign a function expression instead.',
          location,
          range
        );
      }
      if (node.shorthand) {
        // Shorthand is fine as long as key is identifier, but check value
      }
    }
  }

  // Recursively validate all child nodes
  for (const key of Object.keys(node)) {
    if (
      key === 'loc' ||
      key === 'comments' ||
      key === 'tokens' ||
      key === 'leadingComments' ||
      key === 'trailingComments' ||
      key === 'innerComments'
    ) {
      continue;
    }
    const child = node[key];
    if (Array.isArray(child)) {
      for (const item of child) {
        validateAst(item);
      }
    } else if (child && typeof child === 'object') {
      validateAst(child);
    }
  }
}
