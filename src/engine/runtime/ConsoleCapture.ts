/**
 * CodeFlow — Console Output Capture Subsystem
 * 
 * Captures `console.log()` calls into structured runtime results.
 * Formats values safely without accessing host console or leaking memory.
 */

import { ConsoleLogEntry, DEFAULT_RESOURCE_LIMITS, ResourceLimits } from '../types/options.js';
import { RuntimeValue } from '../types/values.js';
import { Heap } from '../memory/Heap.js';
import { ResourceLimitError } from '../errors/InterpreterError.js';

export class ConsoleCapture {
  private logs: ConsoleLogEntry[] = [];
  private totalOutputLength = 0;
  private readonly limits: ResourceLimits;

  constructor(limits?: Partial<ResourceLimits>) {
    this.limits = {
      ...DEFAULT_RESOURCE_LIMITS,
      ...limits
    };
  }

  public log(args: RuntimeValue[], heap: Heap, step: number): void {
    if (this.logs.length >= this.limits.maxConsoleLogs) {
      throw new ResourceLimitError(
        'maxConsoleLogs',
        this.limits.maxConsoleLogs,
        'Maximum recorded console log count reached.'
      );
    }

    const formattedArgs: string[] = args.map(arg => this.formatValue(arg, heap, new Set()));
    const raw = formattedArgs.join(' ');

    if (this.totalOutputLength + raw.length > this.limits.maxConsoleOutputLength) {
      throw new ResourceLimitError(
        'maxConsoleOutputLength',
        this.limits.maxConsoleOutputLength,
        'Maximum console output character length exceeded.'
      );
    }

    this.totalOutputLength += raw.length;

    this.logs.push({
      step,
      args: formattedArgs,
      raw,
      timestamp: Date.now()
    });
  }

  public formatValue(val: RuntimeValue, heap: Heap, visited: Set<string>): string {
    switch (val.type) {
      case 'number':
      case 'boolean':
        return String(val.value);
      case 'string':
        return val.value;
      case 'null':
        return 'null';
      case 'undefined':
        return 'undefined';
      case 'function':
        return `[Function: ${val.name || 'anonymous'}]`;
      case 'native_function':
        return `[NativeFunction: ${val.name}]`;
      case 'reference': {
        if (visited.has(val.heapId)) {
          return '[Circular]';
        }
        visited.add(val.heapId);

        try {
          const entity = heap.getEntity(val.heapId);
          if (entity.type === 'array') {
            const items = entity.elements.map(el => this.formatValue(el, heap, new Set(visited)));
            return `[ ${items.join(', ')} ]`;
          } else {
            const entries: string[] = [];
            for (const [k, v] of entity.properties.entries()) {
              entries.push(`${k}: ${this.formatValue(v, heap, new Set(visited))}`);
            }
            return `{ ${entries.join(', ')} }`;
          }
        } finally {
          visited.delete(val.heapId);
        }
      }
    }
  }

  public getLogs(): ConsoleLogEntry[] {
    return [...this.logs];
  }

  public reset(): void {
    this.logs = [];
    this.totalOutputLength = 0;
  }
}
