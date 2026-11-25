/**
 * CodeFlow — Guided Onboarding Walkthrough Modal (M9)
 * 
 * First-use guided introduction introducing deterministic execution,
 * visual playback, memory inspection, Execution Studio, Academy, and AI Tutor.
 * Keyboard accessible and skippable.
 */

import React, { useEffect } from 'react';
import { useOnboardingStore } from '../../store/onboardingStore.js';
import { useWorkspaceStore } from '../../store/workspaceStore.js';
import {
  Sparkles,
  Play,
  Layers,
  Activity,
  GraduationCap,
  Bot,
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
  color: string;
  tip?: string;
}

const STEPS: StepContent[] = [
  {
    title: 'Welcome to CodeFlow',
    subtitle: 'A Deterministic JavaScript Visual Runtime & Academy',
    description:
      'CodeFlow is an educational developer tool built to make JavaScript execution transparent. Instead of guessing how code behaves, you can watch every statement execute, observe variables change in memory, and learn step-by-step.',
    icon: <Sparkles size={28} color="#38bdf8" />,
    color: '#38bdf8',
    tip: 'CodeFlow runs entirely in your browser using a custom AST interpreter—safe, deterministic, and offline-capable.'
  },
  {
    title: 'Execute & Step Through Code',
    subtitle: 'Forward & Backward Execution Timeline',
    description:
      'Click "Execute" to run JavaScript code in an isolated Web Worker. Once executed, use the playback toolbar to step forwards, step backwards, or auto-play through each discrete AST instruction.',
    icon: <Play size={28} color="#0ea5e9" />,
    color: '#0ea5e9',
    tip: 'Shortcuts: Press Space to play/pause, Right Arrow to step forward, and Left Arrow to step backward.'
  },
  {
    title: 'Inspect Scopes & Heap Memory',
    subtitle: 'Zero Simulation Drift',
    description:
      'The Inspector panel provides deep visibility into lexical scopes, local variable bindings, call stack frames, and heap references. See pointer aliasing in action when multiple variables reference the same heap object.',
    icon: <Layers size={28} color="#a855f7" />,
    color: '#a855f7',
    tip: 'Click any object in the Heap Inspector to highlight all variable references pointing to it.'
  },
  {
    title: 'Execution Studio',
    subtitle: 'Visual Learning Engine',
    description:
      'Switch to Studio mode to see animated control-flow branches, loop iteration counters, call stack hierarchies, and memory object mutation graphs that update synchronously as you scrub the timeline.',
    icon: <Activity size={28} color="#10b981" />,
    color: '#10b981',
    tip: 'Toggle Focus Mode for an expansive, distraction-free visual canvas.'
  },
  {
    title: 'CodeFlow Academy',
    subtitle: 'Structured Learning & Prediction Challenges',
    description:
      'Master JavaScript across 4 comprehensive learning paths: Foundations, Control Flow, Functions, and Data Structures. Test your mental model with "Predict the Output" challenges evaluated directly against the real interpreter.',
    icon: <GraduationCap size={28} color="#f59e0b" />,
    color: '#f59e0b',
    tip: 'Every prediction and quiz is tracked locally—no accounts, databases, or cloud sync needed.'
  }
];

export const OnboardingModal: React.FC = () => {
  const isOpen = useOnboardingStore((s) => s.isOnboardingOpen);
  const currentStep = useOnboardingStore((s) => s.currentStep);
  const totalSteps = useOnboardingStore((s) => s.totalSteps);
  const nextStep = useOnboardingStore((s) => s.nextStep);
  const prevStep = useOnboardingStore((s) => s.prevStep);
  const skipOnboarding = useOnboardingStore((s) => s.skipOnboarding);
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const setWorkspaceView = useWorkspaceStore((s) => s.setWorkspaceView);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        skipOnboarding();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        nextStep();
      } else if (e.key === 'ArrowLeft') {
        prevStep();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, nextStep, prevStep, skipOnboarding]);

  if (!isOpen) return null;

  const step = STEPS[currentStep] || STEPS[0];
  const isLast = currentStep === STEPS.length - 1;

  const handleFinish = () => {
    completeOnboarding();
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) skipOnboarding();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome walkthrough"
    >
      <div
        className="modal-content"
        style={{
          border: `1px solid ${step.color}40`,
          boxShadow: `0 16px 40px rgba(0, 0, 0, 0.7), 0 0 24px ${step.color}15`
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid #1e293b',
            backgroundColor: '#0c111c'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: step.color,
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}
            >
              Tour • Step {currentStep + 1} of {STEPS.length}
            </span>
          </div>

          <button
            onClick={skipOnboarding}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: '4px'
            }}
            title="Skip Walkthrough (Esc)"
            aria-label="Close walkthrough"
          >
            <X size={16} />
          </button>
        </div>

        {/* Step Body */}
        <div
          style={{
            padding: '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '12px',
                backgroundColor: `${step.color}15`,
                border: `1px solid ${step.color}35`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {step.icon}
            </div>

            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                {step.title}
              </h2>
              <div style={{ fontSize: '12px', color: step.color, fontWeight: 500, marginTop: '2px' }}>
                {step.subtitle}
              </div>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: '13.5px', color: '#cbd5e1', lineHeight: 1.65 }}>
            {step.description}
          </p>

          {step.tip && (
            <div
              style={{
                backgroundColor: '#111827',
                border: '1px solid #1f2937',
                borderRadius: '6px',
                padding: '10px 14px',
                fontSize: '12px',
                color: '#94a3b8',
                lineHeight: 1.5
              }}
            >
              <strong style={{ color: '#e2e8f0' }}>Pro-tip: </strong>
              {step.tip}
            </div>
          )}
        </div>

        {/* Stepper Dots & Navigation Buttons */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderTop: '1px solid #1e293b',
            backgroundColor: '#0c111c'
          }}
        >
          {/* Stepper Dots */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {STEPS.map((s, idx) => (
              <div
                key={idx}
                style={{
                  width: idx === currentStep ? '20px' : '6px',
                  height: '6px',
                  borderRadius: '3px',
                  backgroundColor: idx === currentStep ? step.color : '#334155',
                  transition: 'all 0.2s ease'
                }}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {currentStep > 0 && (
              <button
                onClick={prevStep}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#1e293b',
                  color: '#cbd5e1',
                  border: '1px solid #334155',
                  borderRadius: '6px',
                  padding: '7px 14px',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            )}

            {!isLast ? (
              <button
                onClick={nextStep}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '7px 16px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <span>Next</span>
                <ArrowRight size={13} />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '7px 18px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Check size={14} />
                <span>Start Exploring</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
