/**
 * CodeFlow — Onboarding & Keyboard Shortcuts Store
 * 
 * Manages first-use onboarding walkthrough state, step navigation,
 * shortcuts dialog visibility, and localStorage completion flags.
 */

import { create } from 'zustand';

const ONBOARDING_STORAGE_KEY = 'codeflow_onboarding_completed';

function getInitialCompleted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export interface OnboardingState {
  isOnboardingOpen: boolean;
  currentStep: number;
  totalSteps: number;
  hasCompletedOnboarding: boolean;
  isShortcutsOpen: boolean;

  openOnboarding: () => void;
  closeOnboarding: () => void;
  nextStep: () => void;
  prevStep: () => void;
  skipOnboarding: () => void;
  completeOnboarding: () => void;

  openShortcuts: () => void;
  closeShortcuts: () => void;
  toggleShortcuts: () => void;
}

export const useOnboardingStore = create<OnboardingState>((set, get) => {
  const completed = getInitialCompleted();

  return {
    // Only auto-open if never completed before
    isOnboardingOpen: !completed,
    currentStep: 0,
    totalSteps: 5,
    hasCompletedOnboarding: completed,
    isShortcutsOpen: false,

    openOnboarding: () => {
      set({ isOnboardingOpen: true, currentStep: 0 });
    },

    closeOnboarding: () => {
      set({ isOnboardingOpen: false });
    },

    nextStep: () => {
      const { currentStep, totalSteps, completeOnboarding } = get();
      if (currentStep < totalSteps - 1) {
        set({ currentStep: currentStep + 1 });
      } else {
        completeOnboarding();
      }
    },

    prevStep: () => {
      const { currentStep } = get();
      if (currentStep > 0) {
        set({ currentStep: currentStep - 1 });
      }
    },

    skipOnboarding: () => {
      get().completeOnboarding();
    },

    completeOnboarding: () => {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
        } catch (e) {
          console.warn('Failed to save onboarding completion state:', e);
        }
      }
      set({ isOnboardingOpen: false, hasCompletedOnboarding: true });
    },

    openShortcuts: () => set({ isShortcutsOpen: true }),
    closeShortcuts: () => set({ isShortcutsOpen: false }),
    toggleShortcuts: () => set((state) => ({ isShortcutsOpen: !state.isShortcutsOpen }))
  };
});
