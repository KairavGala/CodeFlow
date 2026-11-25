/**
 * CodeFlow — Simulated Heap Memory Subsystem
 * 
 * Manages dynamically allocated objects and arrays in a dual-space architecture.
 * Enforces reference identity, pointer mutation aliasing, and allocation bounds.
 */

import { HeapArray, HeapEntity, HeapObject } from '../types/heap.js';
import { createNumber, createReference, ReferenceValue, RuntimeValue, V_UNDEFINED } from '../types/values.js';
import { ResourceLimitError, RuntimeTypeError } from '../errors/InterpreterError.js';
import { DEFAULT_RESOURCE_LIMITS, ResourceLimits } from '../types/options.js';

export class Heap {
  private entities: Map<string, HeapEntity> = new Map();
  private nextId = 1;
  private readonly limits: ResourceLimits;

  constructor(limits?: Partial<ResourceLimits>) {
    this.limits = {
      ...DEFAULT_RESOURCE_LIMITS,
      ...limits
    };
  }

  public allocateObject(initialProps: Record<string, RuntimeValue> = {}): ReferenceValue {
    if (this.entities.size >= this.limits.maxHeapObjects) {
      throw new ResourceLimitError(
        'maxHeapObjects',
        this.limits.maxHeapObjects,
        'Simulated heap memory capacity reached.'
      );
    }

    const keys = Object.keys(initialProps);
    if (keys.length > this.limits.maxObjectProperties) {
      throw new ResourceLimitError(
        'maxObjectProperties',
        this.limits.maxObjectProperties,
        'Object property count exceeds limit.'
      );
    }

    const id = `heap-${this.nextId++}`;
    const properties = new Map<string, RuntimeValue>();

    for (const key of keys) {
      properties.set(key, initialProps[key]);
    }

    const obj: HeapObject = {
      id,
      type: 'object',
      properties,
      version: 1
    };

    this.entities.set(id, obj);
    return createReference(id);
  }

  public allocateArray(elements: RuntimeValue[] = []): ReferenceValue {
    if (this.entities.size >= this.limits.maxHeapObjects) {
      throw new ResourceLimitError(
        'maxHeapObjects',
        this.limits.maxHeapObjects,
        'Simulated heap memory capacity reached.'
      );
    }

    if (elements.length > this.limits.maxArrayLength) {
      throw new ResourceLimitError(
        'maxArrayLength',
        this.limits.maxArrayLength,
        'Array length exceeds allowable limit.'
      );
    }

    const id = `heap-${this.nextId++}`;
    const properties = new Map<string, RuntimeValue>();
    properties.set('length', createNumber(elements.length));

    const arr: HeapArray = {
      id,
      type: 'array',
      elements: [...elements],
      properties,
      version: 1
    };

    this.entities.set(id, arr);
    return createReference(id);
  }

  public getEntity(id: string): HeapEntity {
    const entity = this.entities.get(id);
    if (!entity) {
      throw new RuntimeTypeError(`Invalid memory reference "${id}". Object not found in heap.`);
    }
    return entity;
  }

  public getProperty(id: string, prop: string): RuntimeValue {
    const entity = this.getEntity(id);

    if (entity.type === 'array') {
      if (prop === 'length') {
        return createNumber(entity.elements.length);
      }
      // Check if property is numeric index
      const numIndex = Number(prop);
      if (Number.isInteger(numIndex) && numIndex >= 0) {
        if (numIndex < entity.elements.length) {
          return entity.elements[numIndex] ?? V_UNDEFINED;
        }
        return V_UNDEFINED;
      }
      return entity.properties.get(prop) ?? V_UNDEFINED;
    }

    // Object
    return entity.properties.get(prop) ?? V_UNDEFINED;
  }

  public setProperty(id: string, prop: string, value: RuntimeValue): void {
    const entity = this.getEntity(id);
    entity.version = (entity.version || 0) + 1;

    if (entity.type === 'array') {
      if (prop === 'length') {
        if (value.type !== 'number' || value.value < 0 || !Number.isInteger(value.value)) {
          throw new RuntimeTypeError('Invalid array length');
        }
        if (value.value > this.limits.maxArrayLength) {
          throw new ResourceLimitError('maxArrayLength', this.limits.maxArrayLength, 'Array expansion exceeds limit.');
        }
        entity.elements.length = value.value;
        return;
      }

      const numIndex = Number(prop);
      if (Number.isInteger(numIndex) && numIndex >= 0) {
        this.setIndex(id, numIndex, value);
        return;
      }

      entity.properties.set(prop, value);
      return;
    }

    // Object
    if (!entity.properties.has(prop) && entity.properties.size >= this.limits.maxObjectProperties) {
      throw new ResourceLimitError(
        'maxObjectProperties',
        this.limits.maxObjectProperties,
        'Cannot add new property: object property count limit reached.'
      );
    }

    entity.properties.set(prop, value);
  }

  public getIndex(id: string, index: number): RuntimeValue {
    const entity = this.getEntity(id);
    if (entity.type === 'array') {
      if (index >= 0 && index < entity.elements.length) {
        return entity.elements[index] ?? V_UNDEFINED;
      }
      return V_UNDEFINED;
    }
    return this.getProperty(id, String(index));
  }

  public setIndex(id: string, index: number, value: RuntimeValue): void {
    const entity = this.getEntity(id);
    entity.version = (entity.version || 0) + 1;

    if (entity.type === 'array') {
      if (index < 0 || !Number.isInteger(index)) {
        entity.properties.set(String(index), value);
        return;
      }

      if (index >= this.limits.maxArrayLength) {
        throw new ResourceLimitError(
          'maxArrayLength',
          this.limits.maxArrayLength,
          `Array index [${index}] exceeds maximum allowable array size (${this.limits.maxArrayLength}).`
        );
      }

      // Fill sparse indices with undefined if expanding
      while (entity.elements.length < index) {
        entity.elements.push(V_UNDEFINED);
      }

      if (index === entity.elements.length) {
        entity.elements.push(value);
      } else {
        entity.elements[index] = value;
      }
      return;
    }

    this.setProperty(id, String(index), value);
  }

  /**
   * Produces a clean serializable snapshot of the entire heap memory.
   */
  public toSummary(): Record<string, any> {
    const summary: Record<string, any> = {};

    for (const [id, entity] of this.entities.entries()) {
      if (entity.type === 'array') {
        summary[id] = {
          type: 'array',
          length: entity.elements.length,
          elements: entity.elements.map(el => this.serializeValue(el))
        };
      } else {
        const props: Record<string, any> = {};
        for (const [k, v] of entity.properties.entries()) {
          props[k] = this.serializeValue(v);
        }
        summary[id] = {
          type: 'object',
          properties: props
        };
      }
    }

    return summary;
  }

  public serializeValue(val: RuntimeValue): any {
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
        return `[Reference: ${val.heapId}]`;
      case 'function':
        return `[Function: ${val.name || '(anonymous)'}]`;
      case 'native_function':
        return `[NativeFunction: ${val.name}]`;
    }
  }

  public reset(): void {
    this.entities.clear();
    this.nextId = 1;
  }
}
