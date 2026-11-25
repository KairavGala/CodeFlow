/**
 * CodeFlow — AST Runtime Evaluator
 * 
 * Deterministic tree-walking AST interpreter.
 * Executes JavaScript AST nodes strictly as inert data structures without
 * eval(), new Function(), or native execution.
 */

import {
  createBoolean,
  createNumber,
  createReference,
  createString,
  EvaluationResult,
  FunctionValue,
  isControlSignal,
  isTruthy,
  NativeFunctionValue,
  ReferenceValue,
  RuntimeValue,
  V_FALSE,
  V_NULL,
  V_TRUE,
  V_UNDEFINED
} from '../types/values.js';
import { Environment } from '../environment/Environment.js';
import { Heap } from '../memory/Heap.js';
import { CallStack } from './CallStack.js';
import { ConsoleCapture } from './ConsoleCapture.js';
import { ResourceLimits } from '../types/options.js';
import {
  ParserError,
  ResourceLimitError,
  RuntimeReferenceError,
  RuntimeTypeError
} from '../errors/InterpreterError.js';
import { evaluateBinary, evaluateUnary, toNumber, toString } from './operations.js';
import { SourcePosition } from '../types/ast.js';
import { ExecutionEventRecorder } from '../recorder/ExecutionEventRecorder.js';

export class Evaluator {
  public instructionCount = 0;
  private startTime = Date.now();
  private readonly limits: ResourceLimits;
  private readonly heap: Heap;
  private readonly callStack: CallStack;
  private readonly consoleCapture: ConsoleCapture;
  private readonly recorder?: ExecutionEventRecorder;

  constructor(
    heap: Heap,
    callStack: CallStack,
    consoleCapture: ConsoleCapture,
    limits?: Partial<ResourceLimits>,
    recorder?: ExecutionEventRecorder
  ) {
    this.heap = heap;
    this.callStack = callStack;
    this.consoleCapture = consoleCapture;
    this.recorder = recorder;
    this.limits = {
      maxSourceLength: limits?.maxSourceLength ?? 50000,
      maxInstructions: limits?.maxInstructions ?? 10000,
      maxCallStackDepth: limits?.maxCallStackDepth ?? 50,
      maxHeapObjects: limits?.maxHeapObjects ?? 1000,
      maxArrayLength: limits?.maxArrayLength ?? 1000,
      maxObjectProperties: limits?.maxObjectProperties ?? 500,
      maxConsoleLogs: limits?.maxConsoleLogs ?? 500,
      maxConsoleOutputLength: limits?.maxConsoleOutputLength ?? 50000,
      maxEvents: limits?.maxEvents ?? 10000,
      maxSnapshots: limits?.maxSnapshots ?? 5000,
      maxExecutionDurationMs: limits?.maxExecutionDurationMs ?? 3000
    };
  }

  private tick(node: any): void {
    this.instructionCount++;
    if (this.instructionCount > this.limits.maxInstructions) {
      const loc = this.extractLocation(node);
      throw new ResourceLimitError(
        'maxInstructions',
        this.limits.maxInstructions,
        'Maximum instruction count exceeded (potential infinite loop).',
        loc
      );
    }

    if (this.instructionCount % 128 === 0) {
      if (Date.now() - this.startTime > this.limits.maxExecutionDurationMs) {
        const loc = this.extractLocation(node);
        throw new ResourceLimitError(
          'maxExecutionDurationMs',
          this.limits.maxExecutionDurationMs,
          `Maximum execution duration exceeded (${this.limits.maxExecutionDurationMs}ms).`,
          loc
        );
      }
    }
  }

  private extractLocation(node: any): SourcePosition | null {
    if (node?.loc?.start) {
      return {
        line: node.loc.start.line,
        column: node.loc.start.column,
        index: node.start
      };
    }
    return null;
  }

  /**
   * Pre-scans a block or function body to hoist variable and function declarations.
   */
  public hoistDeclarations(bodyNodes: any[], env: Environment, isTopLevelFunctionOrGlobal = false): void {
    // 1. First pass: Hoist function declarations in current scope
    for (const node of bodyNodes) {
      if (node.type === 'FunctionDeclaration') {
        const funcVal = this.createFunctionValue(node, env);
        env.hoistFunction(node.id.name, funcVal);
        this.recorder?.recordVariableDeclare(node.id.name, 'function', this.extractLocation(node), env);
      }
    }

    // 2. Second pass: Hoist `var` declarations up to function/global scope
    const hoistVarsRecursively = (nodes: any[]) => {
      for (const node of nodes) {
        if (!node || typeof node !== 'object') continue;
        if (node.type === 'VariableDeclaration' && node.kind === 'var') {
          for (const declarator of node.declarations) {
            env.hoistVar(declarator.id.name);
            this.recorder?.recordVariableDeclare(declarator.id.name, 'var', this.extractLocation(declarator), env);
          }
        } else if (
          node.type === 'BlockStatement' ||
          node.type === 'IfStatement' ||
          node.type === 'WhileStatement' ||
          node.type === 'ForStatement'
        ) {
          // Traverse nested statements, but do NOT enter nested functions!
          if (node.type === 'BlockStatement') {
            hoistVarsRecursively(node.body);
          } else if (node.type === 'IfStatement') {
            if (node.consequent) hoistVarsRecursively([node.consequent]);
            if (node.alternate) hoistVarsRecursively([node.alternate]);
          } else if (node.type === 'WhileStatement' || node.type === 'ForStatement') {
            if (node.body) hoistVarsRecursively([node.body]);
          }
        }
      }
    };

    if (isTopLevelFunctionOrGlobal) {
      hoistVarsRecursively(bodyNodes);
    }

    // 3. Third pass: Declare lexical let/const in the current environment (TDZ)
    for (const node of bodyNodes) {
      if (node.type === 'VariableDeclaration' && (node.kind === 'let' || node.kind === 'const')) {
        for (const declarator of node.declarations) {
          env.declareLexical(declarator.id.name, node.kind);
          this.recorder?.recordVariableDeclare(declarator.id.name, node.kind, this.extractLocation(declarator), env);
        }
      }
    }
  }

  private createFunctionValue(node: any, env: Environment): FunctionValue {
    const params = node.params.map((p: any) => p.name);
    return {
      type: 'function',
      name: node.id ? node.id.name : null,
      params,
      body: node.body,
      closureEnvId: env.id,
      // Store reference to lexical environment for closure retention
      closureEnv: env
    } as any;
  }

  /**
   * Main evaluation entry point for any AST node.
   */
  public evaluate(node: any, env: Environment): EvaluationResult {
    if (!node) {
      return V_UNDEFINED;
    }

    this.tick(node);

    switch (node.type) {
      case 'File':
        return this.evaluate(node.program, env);

      case 'Program':
        return this.evaluateProgram(node, env);

      case 'BlockStatement':
        return this.evaluateBlock(node, env);

      case 'EmptyStatement':
        return V_UNDEFINED;

      case 'ExpressionStatement':
        return this.evaluate(node.expression, env);

      // Declarations
      case 'VariableDeclaration':
        return this.evaluateVariableDeclaration(node, env);

      case 'FunctionDeclaration':
        // Function declarations are hoisted; evaluation at runtime is a no-op
        return V_UNDEFINED;

      // Literals
      case 'NumericLiteral':
        return createNumber(node.value);

      case 'StringLiteral':
        return createString(node.value);

      case 'BooleanLiteral':
        return createBoolean(node.value);

      case 'NullLiteral':
        return V_NULL;

      case 'Identifier':
        return this.evaluateIdentifier(node, env);

      // Collections
      case 'ArrayExpression':
        return this.evaluateArrayExpression(node, env);

      case 'ObjectExpression':
        return this.evaluateObjectExpression(node, env);

      // Expressions
      case 'BinaryExpression':
        return this.evaluateBinaryExpression(node, env);

      case 'LogicalExpression':
        return this.evaluateLogicalExpression(node, env);

      case 'UnaryExpression':
        return this.evaluateUnaryExpression(node, env);

      case 'UpdateExpression':
        return this.evaluateUpdateExpression(node, env);

      case 'AssignmentExpression':
        return this.evaluateAssignmentExpression(node, env);

      case 'ConditionalExpression':
        return this.evaluateConditionalExpression(node, env);

      case 'MemberExpression':
        return this.evaluateMemberExpression(node, env);

      case 'CallExpression':
        return this.evaluateCallExpression(node, env);

      case 'FunctionExpression':
        return this.createFunctionValue(node, env);

      case 'ParenthesizedExpression':
        return this.evaluate(node.expression, env);

      // Control Flow
      case 'IfStatement':
        return this.evaluateIfStatement(node, env);

      case 'WhileStatement':
        return this.evaluateWhileStatement(node, env);

      case 'ForStatement':
        return this.evaluateForStatement(node, env);

      case 'BreakStatement':
        return { type: 'signal_break' };

      case 'ContinueStatement':
        return { type: 'signal_continue' };

      case 'ReturnStatement': {
        const val = node.argument ? (this.evaluate(node.argument, env) as RuntimeValue) : V_UNDEFINED;
        return { type: 'signal_return', value: val };
      }

      default:
        throw new ParserError(
          `Unhandled AST node type '${node.type}'.`,
          this.extractLocation(node)
        );
    }
  }

  private evaluateProgram(program: any, env: Environment): RuntimeValue {
    this.startTime = Date.now();
    this.recorder?.recordProgramStart(this.extractLocation(program), env);
    this.hoistDeclarations(program.body, env, true);

    let lastResult: RuntimeValue = V_UNDEFINED;
    for (const stmt of program.body) {
      const res = this.evaluate(stmt, env);
      if (isControlSignal(res)) {
        if (res.type === 'signal_return') {
          this.recorder?.recordProgramComplete(this.heap.serializeValue(res.value), this.extractLocation(program), env);
          return res.value;
        }
        throw new ParserError(
          `Illegal control statement '${res.type}' outside of function or loop.`,
          this.extractLocation(stmt)
        );
      }
      if (stmt.type === 'ExpressionStatement') {
        lastResult = res as RuntimeValue;
      }
    }
    this.recorder?.recordProgramComplete(this.heap.serializeValue(lastResult), this.extractLocation(program), env);
    return lastResult;
  }

  private evaluateBlock(block: any, env: Environment): EvaluationResult {
    const blockEnv = new Environment('block', 'block', env);
    this.recorder?.recordScopeEnter('block', this.extractLocation(block), blockEnv);
    this.hoistDeclarations(block.body, blockEnv, false);

    let lastResult: EvaluationResult = V_UNDEFINED;
    for (const stmt of block.body) {
      const res = this.evaluate(stmt, blockEnv);
      if (isControlSignal(res)) {
        this.recorder?.recordScopeExit('block', this.extractLocation(block), env);
        return res; // Bubble up control signal immediately
      }
      lastResult = res;
    }
    this.recorder?.recordScopeExit('block', this.extractLocation(block), env);
    return lastResult;
  }

  private evaluateVariableDeclaration(node: any, env: Environment): RuntimeValue {
    for (const declarator of node.declarations) {
      const name = declarator.id.name;
      let initValue: RuntimeValue = V_UNDEFINED;

      if (declarator.init) {
        initValue = this.evaluate(declarator.init, env) as RuntimeValue;
      } else {
        if (node.kind === 'const') {
          throw new ParserError(
            `Missing initializer in const declaration '${name}'.`,
            this.extractLocation(declarator)
          );
        }
        initValue = V_UNDEFINED;
      }

      env.initialize(name, initValue);
      this.recorder?.recordVariableInit(name, initValue, this.extractLocation(declarator), env);
    }
    return V_UNDEFINED;
  }

  private evaluateIdentifier(node: any, env: Environment): RuntimeValue {
    const name = node.name;
    if (name === 'undefined') return V_UNDEFINED;
    if (name === 'NaN') return createNumber(NaN);
    if (name === 'Infinity') return createNumber(Infinity);

    try {
      return env.get(name);
    } catch (err: any) {
      if (err.location === null) {
        err.location = this.extractLocation(node);
      }
      throw err;
    }
  }

  private evaluateArrayExpression(node: any, env: Environment): ReferenceValue {
    const elements: RuntimeValue[] = [];
    for (const el of node.elements) {
      if (el === null) {
        // Sparse array hole
        elements.push(V_UNDEFINED);
      } else {
        elements.push(this.evaluate(el, env) as RuntimeValue);
      }
    }
    const ref = this.heap.allocateArray(elements);
    this.recorder?.recordHeapAllocate(ref.heapId, 'array', this.extractLocation(node), env);
    return ref;
  }

  private evaluateObjectExpression(node: any, env: Environment): ReferenceValue {
    const properties: Record<string, RuntimeValue> = {};

    for (const prop of node.properties) {
      let keyName: string;
      if (prop.computed) {
        const keyVal = this.evaluate(prop.key, env) as RuntimeValue;
        keyName = toString(keyVal, this.heap);
      } else if (prop.key.type === 'Identifier') {
        keyName = prop.key.name;
      } else if (prop.key.type === 'StringLiteral' || prop.key.type === 'NumericLiteral') {
        keyName = String(prop.key.value);
      } else {
        throw new ParserError('Invalid object property key', this.extractLocation(prop));
      }

      let val: RuntimeValue;
      if (prop.shorthand) {
        val = env.get(keyName);
      } else {
        val = this.evaluate(prop.value, env) as RuntimeValue;
      }

      properties[keyName] = val;
    }

    const ref = this.heap.allocateObject(properties);
    this.recorder?.recordHeapAllocate(ref.heapId, 'object', this.extractLocation(node), env);
    return ref;
  }

  private evaluateBinaryExpression(node: any, env: Environment): RuntimeValue {
    const left = this.evaluate(node.left, env) as RuntimeValue;
    const right = this.evaluate(node.right, env) as RuntimeValue;
    return evaluateBinary(node.operator, left, right, this.heap);
  }

  private evaluateLogicalExpression(node: any, env: Environment): RuntimeValue {
    const left = this.evaluate(node.left, env) as RuntimeValue;

    if (node.operator === '&&') {
      // If left is falsy, short-circuit and return left
      if (!isTruthy(left)) {
        return left;
      }
      return this.evaluate(node.right, env) as RuntimeValue;
    } else if (node.operator === '||') {
      // If left is truthy, short-circuit and return left
      if (isTruthy(left)) {
        return left;
      }
      return this.evaluate(node.right, env) as RuntimeValue;
    }

    throw new RuntimeTypeError(`Unsupported logical operator '${node.operator}'.`);
  }

  private evaluateUnaryExpression(node: any, env: Environment): RuntimeValue {
    if (node.operator === 'typeof' && node.argument.type === 'Identifier') {
      // In JS, typeof on an undeclared identifier does not throw ReferenceError, it returns 'undefined'
      try {
        const arg = this.evaluate(node.argument, env) as RuntimeValue;
        return evaluateUnary(node.operator, arg);
      } catch (err: any) {
        if (err instanceof RuntimeReferenceError && err.message.includes('is not defined')) {
          return createString('undefined');
        }
        throw err;
      }
    }

    const arg = this.evaluate(node.argument, env) as RuntimeValue;
    return evaluateUnary(node.operator, arg);
  }

  private evaluateUpdateExpression(node: any, env: Environment): RuntimeValue {
    const isIncrement = node.operator === '++';
    const isPrefix = node.prefix;

    if (node.argument.type === 'Identifier') {
      const name = node.argument.name;
      const currentVal = env.get(name);
      const currentNum = toNumber(currentVal);
      const newNum = isIncrement ? currentNum + 1 : currentNum - 1;
      const newVal = createNumber(newNum);

      env.set(name, newVal);
      this.recorder?.recordVariableReassign(name, currentVal, newVal, this.extractLocation(node), env);
      return isPrefix ? newVal : createNumber(currentNum);
    } else if (node.argument.type === 'MemberExpression') {
      const objVal = this.evaluate(node.argument.object, env) as RuntimeValue;
      if (objVal.type !== 'reference') {
        throw new RuntimeTypeError(
          `Cannot apply '${node.operator}' to property of non-object.`,
          this.extractLocation(node)
        );
      }
      const propKey = this.resolveMemberKey(node.argument, env);
      const currentVal = this.heap.getProperty(objVal.heapId, propKey);
      const currentNum = toNumber(currentVal);
      const newNum = isIncrement ? currentNum + 1 : currentNum - 1;
      const newVal = createNumber(newNum);

      this.heap.setProperty(objVal.heapId, propKey, newVal);
      const numIdx = Number(propKey);
      if (Number.isInteger(numIdx) && numIdx >= 0) {
        this.recorder?.recordElementChange(objVal.heapId, numIdx, currentVal, newVal, this.extractLocation(node), env);
      } else {
        this.recorder?.recordPropertyChange(objVal.heapId, propKey, currentVal, newVal, this.extractLocation(node), env);
      }
      return isPrefix ? newVal : createNumber(currentNum);
    }

    throw new RuntimeTypeError('Invalid left-hand side in update expression', this.extractLocation(node));
  }

  private evaluateAssignmentExpression(node: any, env: Environment): RuntimeValue {
    const operator = node.operator; // '=', '+=', '-=', etc.

    if (node.left.type === 'Identifier') {
      const name = node.left.name;
      let rightVal = this.evaluate(node.right, env) as RuntimeValue;

      if (operator === '=') {
        const oldVal = env.get(name);
        env.set(name, rightVal);
        this.recorder?.recordVariableReassign(name, oldVal, rightVal, this.extractLocation(node), env);
        return rightVal;
      }

      // Compound assignment: +=, -=, *=, /=, %=, **=
      const binaryOp = operator.slice(0, -1);
      const currentVal = env.get(name);
      const resultVal = evaluateBinary(binaryOp, currentVal, rightVal, this.heap);
      env.set(name, resultVal);
      this.recorder?.recordVariableReassign(name, currentVal, resultVal, this.extractLocation(node), env);
      return resultVal;
    } else if (node.left.type === 'MemberExpression') {
      const objVal = this.evaluate(node.left.object, env) as RuntimeValue;
      if (objVal.type === 'null' || objVal.type === 'undefined') {
        throw new RuntimeTypeError(
          `Cannot set property of ${objVal.type}`,
          this.extractLocation(node.left)
        );
      }
      if (objVal.type !== 'reference') {
        throw new RuntimeTypeError(
          `Cannot set property on non-object value of type '${objVal.type}'.`,
          this.extractLocation(node.left)
        );
      }

      const propKey = this.resolveMemberKey(node.left, env);
      let rightVal = this.evaluate(node.right, env) as RuntimeValue;
      const numIdx = Number(propKey);
      const isArrayIndex = Number.isInteger(numIdx) && numIdx >= 0;

      if (operator === '=') {
        const oldVal = isArrayIndex ? this.heap.getIndex(objVal.heapId, numIdx) : this.heap.getProperty(objVal.heapId, propKey);
        this.heap.setProperty(objVal.heapId, propKey, rightVal);
        if (isArrayIndex) {
          this.recorder?.recordElementChange(objVal.heapId, numIdx, oldVal, rightVal, this.extractLocation(node.left), env);
        } else {
          this.recorder?.recordPropertyChange(objVal.heapId, propKey, oldVal, rightVal, this.extractLocation(node.left), env);
        }
        return rightVal;
      }

      const binaryOp = operator.slice(0, -1);
      const currentVal = isArrayIndex ? this.heap.getIndex(objVal.heapId, numIdx) : this.heap.getProperty(objVal.heapId, propKey);
      const resultVal = evaluateBinary(binaryOp, currentVal, rightVal, this.heap);
      this.heap.setProperty(objVal.heapId, propKey, resultVal);
      if (isArrayIndex) {
        this.recorder?.recordElementChange(objVal.heapId, numIdx, currentVal, resultVal, this.extractLocation(node.left), env);
      } else {
        this.recorder?.recordPropertyChange(objVal.heapId, propKey, currentVal, resultVal, this.extractLocation(node.left), env);
      }
      return resultVal;
    }

    throw new RuntimeTypeError('Invalid left-hand side in assignment', this.extractLocation(node));
  }

  private evaluateConditionalExpression(node: any, env: Environment): RuntimeValue {
    const testVal = this.evaluate(node.test, env) as RuntimeValue;
    if (isTruthy(testVal)) {
      return this.evaluate(node.consequent, env) as RuntimeValue;
    } else {
      return this.evaluate(node.alternate, env) as RuntimeValue;
    }
  }

  private resolveMemberKey(memberNode: any, env: Environment): string {
    if (memberNode.computed) {
      const propVal = this.evaluate(memberNode.property, env) as RuntimeValue;
      return toString(propVal, this.heap);
    } else if (memberNode.property.type === 'Identifier') {
      return memberNode.property.name;
    } else {
      return String(memberNode.property.value);
    }
  }

  private evaluateMemberExpression(node: any, env: Environment): RuntimeValue {
    const objVal = this.evaluate(node.object, env) as RuntimeValue;

    if (objVal.type === 'null' || objVal.type === 'undefined') {
      throw new RuntimeTypeError(
        `Cannot read properties of ${objVal.type} (reading '${node.property.name || 'property'}')`,
        this.extractLocation(node)
      );
    }

    const propKey = this.resolveMemberKey(node, env);

    // Built-in string property support (length and indices)
    if (objVal.type === 'string') {
      if (propKey === 'length') {
        return createNumber(objVal.value.length);
      }
      const numIdx = Number(propKey);
      if (Number.isInteger(numIdx) && numIdx >= 0 && numIdx < objVal.value.length) {
        return createString(objVal.value[numIdx]);
      }
      return V_UNDEFINED;
    }

    if (objVal.type !== 'reference') {
      return V_UNDEFINED;
    }

    return this.heap.getProperty(objVal.heapId, propKey);
  }

  private evaluateCallExpression(node: any, env: Environment): RuntimeValue {
    // Check for special console.log call
    if (
      node.callee.type === 'MemberExpression' &&
      node.callee.object.type === 'Identifier' &&
      node.callee.object.name === 'console' &&
      !node.callee.computed &&
      node.callee.property.name === 'log'
    ) {
      const args = node.arguments.map((arg: any) => this.evaluate(arg, env) as RuntimeValue);
      this.consoleCapture.log(args, this.heap, this.instructionCount);
      const lastLog = this.consoleCapture.getLogs().slice(-1)[0];
      this.recorder?.recordConsoleOutput(lastLog?.raw || '', lastLog?.args || [], this.extractLocation(node), env);
      return V_UNDEFINED;
    }

    const calleeVal = this.evaluate(node.callee, env) as RuntimeValue;
    const args = node.arguments.map((arg: any) => this.evaluate(arg, env) as RuntimeValue);

    if (calleeVal.type === 'native_function') {
      return calleeVal.call(args, this);
    }

    if (calleeVal.type !== 'function') {
      const calleeName = node.callee.name || 'expression';
      throw new RuntimeTypeError(
        `${calleeName} is not a function`,
        this.extractLocation(node)
      );
    }

    // User function call
    return this.invokeFunction(calleeVal, args, this.extractLocation(node));
  }

  public invokeFunction(
    func: FunctionValue,
    args: RuntimeValue[],
    callLoc: SourcePosition | null
  ): RuntimeValue {
    const funcName = func.name || '(anonymous)';
    const closureEnv = (func as any).closureEnv || new Environment('closure', 'function', null);

    // Create function execution environment with closure as lexical parent!
    const funcEnv = new Environment(`function: ${funcName}`, 'function', closureEnv);

    // Push frame to call stack (checks recursion depth limit)
    this.callStack.push(funcName, funcEnv.id, callLoc);
    this.recorder?.recordFunctionCall(funcName, args, callLoc, funcEnv);
    this.recorder?.recordScopeEnter(`function: ${funcName}`, callLoc, funcEnv);

    try {
      // Bind parameters to argument values
      for (let i = 0; i < func.params.length; i++) {
        const paramName = func.params[i];
        const argValue = i < args.length ? args[i] : V_UNDEFINED;
        funcEnv.defineGlobal(paramName, argValue, false);
      }

      // Hoist declarations inside the function body
      if (func.body.type === 'BlockStatement') {
        this.hoistDeclarations(func.body.body, funcEnv, true);

        // Execute function statements
        for (const stmt of func.body.body) {
          const res = this.evaluate(stmt, funcEnv);
          if (isControlSignal(res)) {
            if (res.type === 'signal_return') {
              this.recorder?.recordFunctionReturn(funcName, res.value, this.extractLocation(stmt), funcEnv);
              return res.value;
            }
            throw new ParserError(
              `Illegal control statement '${res.type}' outside loop.`,
              this.extractLocation(stmt)
            );
          }
        }
      } else {
        // Single expression body
        const res = this.evaluate(func.body, funcEnv);
        if (isControlSignal(res)) {
          if (res.type === 'signal_return') {
            this.recorder?.recordFunctionReturn(funcName, res.value, this.extractLocation(func.body), funcEnv);
            return res.value;
          }
        }
        this.recorder?.recordFunctionReturn(funcName, res as RuntimeValue, this.extractLocation(func.body), funcEnv);
        return res as RuntimeValue;
      }

      this.recorder?.recordFunctionReturn(funcName, V_UNDEFINED, callLoc, funcEnv);
      return V_UNDEFINED;
    } finally {
      this.recorder?.recordScopeExit(`function: ${funcName}`, callLoc, closureEnv);
      this.callStack.pop();
    }
  }

  private evaluateIfStatement(node: any, env: Environment): EvaluationResult {
    const testVal = this.evaluate(node.test, env) as RuntimeValue;
    const isTestTruthy = isTruthy(testVal);
    this.recorder?.recordCondition(isTestTruthy, this.extractLocation(node.test), env);

    if (isTestTruthy) {
      this.recorder?.recordBranch('if', this.extractLocation(node.consequent), env);
      return this.evaluate(node.consequent, env);
    } else if (node.alternate) {
      const branchType = node.alternate.type === 'IfStatement' ? 'else_if' : 'else';
      this.recorder?.recordBranch(branchType, this.extractLocation(node.alternate), env);
      return this.evaluate(node.alternate, env);
    }

    return V_UNDEFINED;
  }

  private evaluateWhileStatement(node: any, env: Environment): EvaluationResult {
    let iteration = 0;
    while (true) {
      this.tick(node);
      const testVal = this.evaluate(node.test, env) as RuntimeValue;
      const isTestTruthy = isTruthy(testVal);
      this.recorder?.recordCondition(isTestTruthy, this.extractLocation(node.test), env);
      if (!isTestTruthy) {
        break;
      }

      iteration++;
      this.recorder?.recordLoopIteration('while', iteration, this.extractLocation(node), env);

      const res = this.evaluate(node.body, env);
      if (isControlSignal(res)) {
        if (res.type === 'signal_return') {
          return res;
        }
        if (res.type === 'signal_break') {
          break;
        }
        if (res.type === 'signal_continue') {
          continue;
        }
      }
    }

    return V_UNDEFINED;
  }

  private evaluateForStatement(node: any, env: Environment): EvaluationResult {
    // For-loop creates a loop environment for `init`
    const forEnv = new Environment('for-loop', 'block', env);

    if (node.init) {
      if (node.init.type === 'VariableDeclaration') {
        this.hoistDeclarations([node.init], forEnv, false);
        this.evaluate(node.init, forEnv);
      } else {
        this.evaluate(node.init, forEnv);
      }
    }

    let iteration = 0;
    while (true) {
      this.tick(node);

      if (node.test) {
        const testVal = this.evaluate(node.test, forEnv) as RuntimeValue;
        const isTestTruthy = isTruthy(testVal);
        this.recorder?.recordCondition(isTestTruthy, this.extractLocation(node.test), forEnv);
        if (!isTestTruthy) {
          break;
        }
      }

      iteration++;
      this.recorder?.recordLoopIteration('for', iteration, this.extractLocation(node), forEnv);

      // Per-iteration environment for lexical `let` loop variable capture
      const iterEnv = new Environment('for-iteration', 'block', forEnv);

      const res = this.evaluate(node.body, iterEnv);
      if (isControlSignal(res)) {
        if (res.type === 'signal_return') {
          return res;
        }
        if (res.type === 'signal_break') {
          break;
        }
        if (res.type === 'signal_continue') {
          // Fall through to update expression
        }
      }

      if (node.update) {
        this.evaluate(node.update, forEnv);
      }
    }

    return V_UNDEFINED;
  }
}
