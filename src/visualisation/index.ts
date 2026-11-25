/**
 * CodeFlow — Visual Learning Engine (M7)
 * 
 * Public API for the visual state adapter, data models, and helpers.
 */

export * from './types.js';
export {
  adaptExecutionVisualState,
  createEmptyVisualState,
  extractHeapId
} from './VisualStateAdapter.js';
