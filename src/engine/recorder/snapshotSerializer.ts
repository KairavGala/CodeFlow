/**
 * CodeFlow — Snapshot Serialization Engine
 * 
 * Safely serializes the entire runtime state into immutable, detached snapshots.
 * Deeply clones bindings and heap entities while preserving reference identity.
 */

import { Environment } from '../environment/Environment.js';
import { CallStack } from '../runtime/CallStack.js';
import { Heap } from '../memory/Heap.js';
import { ConsoleCapture } from '../runtime/ConsoleCapture.js';
import {
  BindingSnapshot,
  EnvironmentSnapshotRecord,
  ExecutionSnapshot,
  ExecutionStatus,
  HeapEntitySnapshot,
  StackFrameSnapshot
} from '../types/snapshot.js';
import { ExecutionEvent } from '../types/events.js';
import { SourcePosition } from '../types/ast.js';
import { SerializableError } from '../types/error.js';
import { RuntimeValue } from '../types/values.js';

export function serializeRuntimeValue(val: RuntimeValue | undefined): any {
  if (val === undefined) {
    return undefined;
  }
  switch (val.type) {
    case 'number':
    case 'string':
    case 'boolean':
      return val.value;
    case 'null':
      return null;
    case 'undefined':
      return undefined;
    case 'reference':
      return { __ref: val.heapId };
    case 'function':
      return `[Function: ${val.name || '(anonymous)'}]`;
    case 'native_function':
      return `[NativeFunction: ${val.name}]`;
    default:
      return undefined;
  }
}

export interface SnapshotCache {
  heapCache: Map<string, { version: number; snapshot: HeapEntitySnapshot }>;
  envCache: Map<string, { version: number; snapshot: EnvironmentSnapshotRecord }>;
}

export function createSnapshotCache(): SnapshotCache {
  return {
    heapCache: new Map(),
    envCache: new Map()
  };
}

export function captureEnvironmentHierarchy(
  activeEnv: Environment,
  callStack: CallStack,
  cache?: SnapshotCache
): Record<string, EnvironmentSnapshotRecord> {
  const result: Record<string, EnvironmentSnapshotRecord> = {};

  const processEnv = (env: Environment | null) => {
    let current: Environment | null = env;
    while (current && !result[current.id]) {
      const cached = cache?.envCache.get(current.id);
      if (cached && cached.version === current.version) {
        result[current.id] = cached.snapshot;
        current = current.parent;
        continue;
      }

      const bindingsSnapshot: Record<string, BindingSnapshot> = {};
      const bindingsMap = (current as any).bindings as Map<string, any>;

      if (bindingsMap) {
        for (const [name, binding] of bindingsMap.entries()) {
          bindingsSnapshot[name] = {
            kind: binding.kind,
            state: binding.state,
            value: serializeRuntimeValue(binding.value),
            isConstant: binding.isConstant
          };
        }
      }

      const envRecord: EnvironmentSnapshotRecord = {
        id: current.id,
        name: current.name,
        type: current.type,
        parentId: current.parent ? current.parent.id : null,
        bindings: bindingsSnapshot
      };

      if (cache) {
        cache.envCache.set(current.id, {
          version: current.version,
          snapshot: envRecord
        });
      }

      result[current.id] = envRecord;
      current = current.parent;
    }
  };

  // 1. Process active environment up to global
  processEnv(activeEnv);

  return result;
}

export function captureHeapSnapshot(heap: Heap, cache?: SnapshotCache): Record<string, HeapEntitySnapshot> {
  const result: Record<string, HeapEntitySnapshot> = {};
  const entitiesMap = (heap as any).entities as Map<string, any>;

  if (entitiesMap) {
    for (const [id, entity] of entitiesMap.entries()) {
      const version = entity.version || 0;
      const cached = cache?.heapCache.get(id);
      if (cached && cached.version === version) {
        result[id] = cached.snapshot;
        continue;
      }

      let entitySnapshot: HeapEntitySnapshot;
      if (entity.type === 'array') {
        entitySnapshot = {
          id,
          type: 'array',
          properties: { length: entity.elements.length },
          elements: entity.elements.map((el: any) => serializeRuntimeValue(el))
        };
      } else {
        const props: Record<string, any> = {};
        for (const [k, v] of entity.properties.entries()) {
          props[k] = serializeRuntimeValue(v);
        }
        entitySnapshot = {
          id,
          type: 'object',
          properties: props
        };
      }

      if (cache) {
        cache.heapCache.set(id, {
          version,
          snapshot: entitySnapshot
        });
      }

      result[id] = entitySnapshot;
    }
  }

  return result;
}

export function captureCallStackSnapshot(callStack: CallStack): StackFrameSnapshot[] {
  const frames = (callStack as any).frames as any[];
  if (!frames) return [];

  return frames.map((frame, idx) => ({
    frameId: `frame-${idx}`,
    functionName: frame.functionName,
    callLocation: frame.callLocation ? { ...frame.callLocation } : null,
    environmentId: frame.environmentId
  }));
}

export function createSnapshot(params: {
  stepIndex: number;
  event: ExecutionEvent;
  location: SourcePosition | null;
  activeEnv: Environment;
  callStack: CallStack;
  heap: Heap;
  consoleCapture: ConsoleCapture;
  status: ExecutionStatus;
  error?: SerializableError;
  cache?: SnapshotCache;
}): ExecutionSnapshot {
  return {
    stepIndex: params.stepIndex,
    event: { ...params.event },
    location: params.location ? { ...params.location } : null,
    activeEnvironmentId: params.activeEnv.id,
    callStack: captureCallStackSnapshot(params.callStack),
    environments: captureEnvironmentHierarchy(params.activeEnv, params.callStack, params.cache),
    heap: captureHeapSnapshot(params.heap, params.cache),
    consoleOutput: params.consoleCapture.getLogs(),
    status: params.status,
    error: params.error ? { ...params.error } : undefined
  };
}
