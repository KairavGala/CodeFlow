/**
 * CodeFlow — Guided Onboarding Walkthrough Modal
 *
 * First-use guided introduction introducing deterministic execution,
 * visual playback, memory inspection, Execution Studio, and local AI Tutor.
 * Keyboard accessible and skippable.
 */

import React, { useCallback, useRef } from 'react';
import { useOnboardingStore } from '../../store/onboardingStore.js';
import { useModalFocusTrap } from '../../utils/useModalFocusTrap.js';
import {
  Code2,
  Play,
  RotateCcw,
  Activity,
  Layers,
  MessageSquareCode,
  ArrowRight,
  ArrowLeft,
  X,
  Check
} from 'lucide-react';

interface StepContent {
  title: string;
  subtitle: string;
  description: string;
  icon: React.ReactNode;
  accent: string;
  tip?: string;
}

const STEPS: StepContent[] = [
  {
    title: 'Write or load code',
    subtitle: 'Monaco editor & built-in examples',
    description:
      'Write JavaScript in the editor or pick one of the curated examples (closures, recursion, loops, and heap aliasing).',
    icon: <Code2 size={24} strokeWidth={1.5} color="#38bdf8" />,
    accent: '#38bdf8',
    tip: 'Supports ES2020 variables, functions, closures, loops, conditionals, arrays, and objects.'
  },
  {
    title: 'Execute deterministically',
    subtitle: 'Isolated browser worker',
    description:
      'Click Execute (or press Ctrl+Enter) to trace every variable, branch, loop, and function call safely inside an isolated background worker.',
    icon: <Play size={24} strokeWidth={1.5} color="#38bdf8" />,
    accent: '#38bdf8',
    tip: 'Built-in limits protect against infinite loops (10k steps) and deep recursion (50 frames).'
  },
  {
    title: 'Step backward and forward',
    subtitle: 'Bidirectional playback bar',
    description:
      'Step forward (Right Arrow), step backward (Left Arrow), auto-play, or scrub along the timeline.',
    icon: <RotateCcw size={24} strokeWidth={1.5} color="#4cc38a" />,
    accent: '#4cc38a',
    tip: 'Immutable runtime snapshots are recorded at every step for instant reverse stepping.'
  },
  {
    title: 'Watch visualisations update',
    subtitle: 'Live Execution Studio',
    description:
      'Observe statement maps, if/else branch evaluations, loop cycles, recursion call trees, and heap allocations update per step.',
    icon: <Activity size={24} strokeWidth={1.5} color="#4cc38a" />,
    accent: '#4cc38a',
    tip: 'Auto-lens selects the relevant visualiser automatically as you step through statements.'
  },
  {
    title: 'Inspect scopes & heap memory',
    subtitle: 'Runtime state inspector',
    description:
      'Switch to Inspect view to examine lexical scope chains, Temporal Dead Zone states, stack frames, and heap pointers.',
    icon: <Layers size={24} strokeWidth={1.5} color="#a78bfa" />,
    accent: '#a78bfa',
    tip: 'Select any heap object to highlight every variable pointing to the same allocation.'
  },
  {
    title: 'Offline-first AI Tutor',
    subtitle: 'Grounded in recorded telemetry',
    description:
      'Open the optional AI Tutor drawer for instant local step, variable, branch, and error explanations grounded in real snapshots.',
    icon: <MessageSquareCode size={24} strokeWidth={1.5} color="#e5a93b" />,
    accent: '#e5a93b',
    tip: 'All visual execution, inspection, and quick explanations run locally without an API key.'
  }
];

export interface OnboardingModalProps {
  isOpenOverride?: boolean;
  currentStepOverride?: number;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpenOverride,
  currentStepOverride
}) => {
  const storeIsOpen = useOnboardingStore((s) => s.isOnboardingOpen);
  const storeStep = useOnboardingStore((s) => s.currentStep);
  const isOpen = isOpenOverride !== undefined ? isOpenOverride : storeIsOpen;
  const currentStep = currentStepOverride !== undefined ? currentStepOverride : storeStep;
  const nextStep = useOnboardingStore((s) => s.nextStep);
  const prevStep = useOnboardingStore((s) => s.prevStep);
  const skipOnboarding = useOnboardingStore((s) => s.skipOnboarding);
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const dialogRef = useRef<HTMLDivElement>(null);

  const handleArrowNav = useCallback(
    (dir: 'prev' | 'next') => {
      if (dir === 'next') nextStep();
      else prevStep();
    },
    [nextStep, prevStep]
  );

  useModalFocusTrap(isOpen, dialogRef, skipOnboarding, handleArrowNav);

  if (!isOpen) return null;

  const step = STEPS[currentStep] || STEPS[0];
  const isLast = currentStep === STEPS.length - 1;

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) skipOnboarding();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-label="Welcome walkthrough"
        tabIndex={-1}
        style={{ maxWidth: '580px' }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-panel-header)'
          }}
        >
          <span className="tabular-nums" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
            Walkthrough · Step {currentStep + 1} of {STEPS.length}
          </span>

          <button
            type="button"
            onClick={skipOnboarding}
            title="Close (Esc)"
            aria-label="Close walkthrough"
            className="cf-btn"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: '4px',
              borderRadius: '6px'
            }}
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div
          style={{
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            backgroundColor: 'var(--bg-panel)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-surface-active)',
                border: '1px solid var(--border-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {step.icon}
            </div>

            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>
                {step.title}
              </h2>
              <div style={{ fontSize: '12.5px', color: step.accent, fontWeight: 400, marginTop: '2px' }}>
                {step.subtitle}
              </div>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {step.description}
          </p>

          {step.tip && (
            <div
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                padding: '10px 12px',
                fontSize: '12px',
                color: 'var(--text-secondary)',
                lineHeight: 1.5
              }}
            >
              {step.tip}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-panel-header)'
          }}
        >
          {/* Stepper Dots */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {STEPS.map((_s, idx) => (
              <div
                key={idx}
                style={{
                  width: idx === currentStep ? '20px' : '6px',
                  height: '6px',
                  borderRadius: '3px',
                  backgroundColor: idx === currentStep ? 'var(--accent-cyan)' : 'var(--border-strong)',
                  transition: 'width 180ms var(--ease-out), background-color 180ms var(--ease-out)'
                }}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {!isLast && (
              <button
                type="button"
                onClick={skipOnboarding}
                className="cf-btn"
                style={{
                  height: '32px',
                  backgroundColor: 'transparent',
                  color: 'var(--text-muted)',
                  border: '1px solid transparent',
                  borderRadius: '8px',
                  padding: '0 10px',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                Skip
              </button>
            )}

            {currentStep > 0 && (
              <button
                type="button"
                onClick={prevStep}
                className="cf-btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  height: '32px',
                  backgroundColor: 'var(--bg-surface-active)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '8px',
                  padding: '0 12px',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                <ArrowLeft size={13} strokeWidth={1.5} />
                <span>Back</span>
              </button>
            )}

            {!isLast ? (
              <button
                type="button"
                onClick={nextStep}
                className="cf-btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  height: '32px',
                  backgroundColor: 'var(--text-primary)',
                  color: 'var(--bg-canvas)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0 14px',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                <span>Next</span>
                <ArrowRight size={13} strokeWidth={1.5} />
              </button>
            ) : (
              <button
                type="button"
                onClick={completeOnboarding}
                className="cf-btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  height: '32px',
                  backgroundColor: 'var(--text-primary)',
                  color: 'var(--bg-canvas)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0 16px',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                <Check size={14} strokeWidth={1.75} />
                <span>Start exploring</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
