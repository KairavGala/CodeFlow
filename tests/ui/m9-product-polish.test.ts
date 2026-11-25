/**
 * CodeFlow — Milestone 9 (M9) Product Polish & UX Verification Tests
 * 
 * Verifies onboarding state transitions, keyboard shortcut modal controls,
 * navigation state preservation across views, error presentation consistency,
 * and design system tokens.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useOnboardingStore } from '../../src/store/onboardingStore.js';
import { useWorkspaceStore } from '../../src/store/workspaceStore.js';
import { useAcademyStore } from '../../src/store/academyStore.js';
import { classifyProviderError } from '../../server/services/ai-errors.js';

describe('CodeFlow M9 — Product Polish & UX Architecture', () => {
  beforeEach(() => {
    // Reset stores
    useOnboardingStore.setState({
      isOnboardingOpen: false,
      currentStep: 0,
      hasCompletedOnboarding: false,
      isShortcutsOpen: false
    });
    useWorkspaceStore.getState().resetExecution();
  });

  describe('Onboarding Walkthrough Flow', () => {
    it('should initialize and allow opening walkthrough', () => {
      const store = useOnboardingStore.getState();
      expect(store.currentStep).toBe(0);

      store.openOnboarding();
      expect(useOnboardingStore.getState().isOnboardingOpen).toBe(true);
      expect(useOnboardingStore.getState().currentStep).toBe(0);
    });

    it('should step through onboarding walkthrough forward and backward', () => {
      const store = useOnboardingStore.getState();
      store.openOnboarding();

      store.nextStep();
      expect(useOnboardingStore.getState().currentStep).toBe(1);

      store.nextStep();
      expect(useOnboardingStore.getState().currentStep).toBe(2);

      store.prevStep();
      expect(useOnboardingStore.getState().currentStep).toBe(1);
    });

    it('should complete and persist onboarding when reaching final step or skipping', () => {
      const store = useOnboardingStore.getState();
      store.openOnboarding();

      store.skipOnboarding();
      expect(useOnboardingStore.getState().isOnboardingOpen).toBe(false);
      expect(useOnboardingStore.getState().hasCompletedOnboarding).toBe(true);
    });
  });

  describe('Keyboard Shortcuts Modal', () => {
    it('should toggle and manage shortcuts cheatsheet visibility', () => {
      const store = useOnboardingStore.getState();
      expect(store.isShortcutsOpen).toBe(false);

      store.openShortcuts();
      expect(useOnboardingStore.getState().isShortcutsOpen).toBe(true);

      store.closeShortcuts();
      expect(useOnboardingStore.getState().isShortcutsOpen).toBe(false);

      store.toggleShortcuts();
      expect(useOnboardingStore.getState().isShortcutsOpen).toBe(true);
    });
  });

  describe('View Switching & State Preservation', () => {
    it('should switch between Academy, Studio, and Inspector without erasing code or execution state', async () => {
      const wsStore = useWorkspaceStore.getState();
      const testCode = 'let score = 42;\nscore = score + 8;';

      // Load code and set view
      wsStore.loadExample(testCode);
      wsStore.setWorkspaceView('studio');
      expect(useWorkspaceStore.getState().workspaceView).toBe('studio');
      expect(useWorkspaceStore.getState().sourceCode).toBe(testCode);

      // Execute code
      await wsStore.runExecution();
      expect(useWorkspaceStore.getState().session).not.toBeNull();
      expect(useWorkspaceStore.getState().totalSteps).toBeGreaterThan(0);

      // Switch to Academy
      useWorkspaceStore.getState().setWorkspaceView('academy');
      expect(useWorkspaceStore.getState().workspaceView).toBe('academy');
      // Verify workspace session and source code were preserved!
      expect(useWorkspaceStore.getState().sourceCode).toBe(testCode);
      expect(useWorkspaceStore.getState().session).not.toBeNull();

      // Switch to Classic Inspector
      useWorkspaceStore.getState().setWorkspaceView('classic');
      expect(useWorkspaceStore.getState().workspaceView).toBe('classic');
      expect(useWorkspaceStore.getState().sourceCode).toBe(testCode);
      expect(useWorkspaceStore.getState().session).not.toBeNull();
    });

    it('should preserve Academy lesson selection and progress across views', () => {
      const academyStore = useAcademyStore.getState();
      academyStore.selectLesson('control-flow-2');

      expect(useAcademyStore.getState().currentLessonId).toBe('control-flow-2');

      // Switch main workspace view to studio and back
      useWorkspaceStore.getState().setWorkspaceView('studio');
      expect(useWorkspaceStore.getState().workspaceView).toBe('studio');

      useWorkspaceStore.getState().setWorkspaceView('academy');
      expect(useAcademyStore.getState().currentLessonId).toBe('control-flow-2');
    });
  });

  describe('Error & Quota Presentation Consistency', () => {
    it('should correctly classify non-retryable daily AI quota exhaustion', () => {
      const upstreamDailyQuotaError = {
        status: 429,
        error: {
          code: 429,
          status: 'RESOURCE_EXHAUSTED',
          message: 'Resource has been exhausted (e.g. check quota).',
          details: [
            {
              '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
              violations: [
                {
                  quotaMetric: 'generate_content_requests_per_day',
                  quotaValue: '20'
                }
              ]
            }
          ]
        }
      };

      const classified = classifyProviderError(upstreamDailyQuotaError);
      expect(classified.code).toBe('AI_QUOTA_EXCEEDED');
      expect(classified.isRetryable).toBe(false);
      expect(classified.userMessage).toContain('daily request quota');
    });

    it('should correctly classify retryable transient rate limits', () => {
      const upstreamTransientError = {
        status: 429,
        message: 'Rate limit exceeded. Please retry after 1s.'
      };

      const classified = classifyProviderError(upstreamTransientError);
      expect(classified.code).toBe('AI_RATE_LIMITED');
      expect(classified.isRetryable).toBe(true);
    });
  });
});
