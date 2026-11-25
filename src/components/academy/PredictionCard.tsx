/**
 * CodeFlow Academy — Real Interpreter Prediction Challenge Component
 * 
 * Prompts the learner to predict runtime execution behavior before running.
 * Verifies answers against real interpreter execution and provides instant
 * visual and pedagogical feedback.
 */

import React from 'react';
import { useAcademyStore } from '../../store/academyStore.js';
import { getLessonById } from '../../academy/curriculum.js';
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Code2
} from 'lucide-react';

export const PredictionCard: React.FC = () => {
  const currentLessonId = useAcademyStore((s) => s.currentLessonId);
  const selectedOptionId = useAcademyStore((s) => s.selectedPredictionOptionId);
  const predictionResult = useAcademyStore((s) => s.predictionResult);
  const isEvaluating = useAcademyStore((s) => s.isEvaluatingPrediction);
  const selectOption = useAcademyStore((s) => s.selectPredictionOption);
  const submitPrediction = useAcademyStore((s) => s.submitPrediction);
  const resetPrediction = useAcademyStore((s) => s.resetPrediction);
  const setActiveLessonTab = useAcademyStore((s) => s.setActiveLessonTab);

  const lesson = getLessonById(currentLessonId);
  if (!lesson) return null;

  const challenge = lesson.prediction;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        maxWidth: '850px',
        margin: '0 auto',
        padding: '20px 0'
      }}
    >
      {/* Challenge Header */}
      <div
        style={{
          backgroundColor: '#0f172a',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px'
        }}
      >
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            backgroundColor: 'rgba(56, 189, 248, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <Sparkles size={18} color="#38bdf8" />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#38bdf8',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}
            >
              Predict the Output Challenge
            </span>
            <span
              style={{
                fontSize: '11px',
                color: '#64748b',
                backgroundColor: '#1e293b',
                padding: '1px 6px',
                borderRadius: '4px'
              }}
            >
              Evaluated via Deterministic Interpreter
            </span>
          </div>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', margin: 0 }}>
            {challenge.prompt}
          </h3>
        </div>
      </div>

      {/* Target Code Snippet */}
      <div
        style={{
          backgroundColor: '#0a0e17',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            backgroundColor: '#131b2e',
            borderBottom: '1px solid #1e293b',
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Code2 size={13} color="#94a3b8" />
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8' }}>
            Target Code Snippet
          </span>
        </div>
        <pre
          style={{
            margin: 0,
            padding: '16px',
            fontSize: '13px',
            fontFamily: 'var(--font-mono, monospace)',
            color: '#38bdf8',
            lineHeight: 1.6,
            overflowX: 'auto',
            backgroundColor: '#070b12'
          }}
        >
          <code>{challenge.code}</code>
        </pre>
      </div>

      {/* Prediction Options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8' }}>
          Select your prediction:
        </span>
        {challenge.options.map((option) => {
          const isSelected = selectedOptionId === option.id;
          const isSubmitted = predictionResult !== null;
          const isThisCorrect = option.id === challenge.correctOptionId;

          let borderColor = '#1e293b';
          let bgColor = '#0f172a';

          if (isSubmitted) {
            if (isThisCorrect) {
              borderColor = '#10b981';
              bgColor = 'rgba(16, 185, 129, 0.1)';
            } else if (isSelected && !predictionResult.isCorrect) {
              borderColor = '#f43f5e';
              bgColor = 'rgba(244, 63, 94, 0.1)';
            }
          } else if (isSelected) {
            borderColor = '#0284c7';
            bgColor = 'rgba(2, 132, 199, 0.15)';
          }

          return (
            <div
              key={option.id}
              onClick={() => {
                if (!isSubmitted) {
                  selectOption(option.id);
                }
              }}
              style={{
                backgroundColor: bgColor,
                border: `1.5px solid ${borderColor}`,
                borderRadius: '8px',
                padding: '14px 16px',
                cursor: isSubmitted ? 'default' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    border: `2px solid ${isSelected ? (isSubmitted ? (predictionResult?.isCorrect ? '#10b981' : '#f43f5e') : '#38bdf8') : '#475569'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isSelected ? (isSubmitted ? (predictionResult?.isCorrect ? '#10b981' : '#f43f5e') : '#38bdf8') : 'transparent'
                  }}
                >
                  {isSelected && (
                    <div
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: '#ffffff'
                      }}
                    />
                  )}
                </div>
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 500,
                    color: isSelected ? '#ffffff' : '#cbd5e1',
                    fontFamily: typeof option.value === 'number' || typeof option.value === 'boolean' ? 'monospace' : 'inherit'
                  }}
                >
                  {option.label}
                </span>
              </div>

              {isSubmitted && isThisCorrect && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10b981', fontSize: '12px', fontWeight: 600 }}>
                  <CheckCircle2 size={16} />
                  <span>Correct Answer</span>
                </div>
              )}

              {isSubmitted && isSelected && !predictionResult.isCorrect && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#f43f5e', fontSize: '12px', fontWeight: 600 }}>
                  <XCircle size={16} />
                  <span>Your Prediction</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Action Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
        {!predictionResult ? (
          <button
            onClick={submitPrediction}
            disabled={!selectedOptionId || isEvaluating}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: selectedOptionId ? '#0284c7' : '#1e293b',
              color: selectedOptionId ? '#ffffff' : '#64748b',
              border: 'none',
              borderRadius: '6px',
              padding: '10px 20px',
              fontWeight: 600,
              fontSize: '13px',
              cursor: selectedOptionId ? 'pointer' : 'not-allowed',
              transition: 'background-color 0.15s ease'
            }}
          >
            <Play size={14} fill={selectedOptionId ? '#ffffff' : '#64748b'} />
            <span>{isEvaluating ? 'Executing Interpreter...' : 'Submit & Execute Snippet'}</span>
          </button>
        ) : (
          <button
            onClick={resetPrediction}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#1e293b',
              color: '#cbd5e1',
              border: '1px solid #334155',
              borderRadius: '6px',
              padding: '8px 16px',
              fontWeight: 500,
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={13} />
            <span>Retry Challenge</span>
          </button>
        )}
      </div>

      {/* Result & Pedagogical Feedback */}
      {predictionResult && (
        <div
          style={{
            backgroundColor: predictionResult.isCorrect ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)',
            border: `1px solid ${predictionResult.isCorrect ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
            borderRadius: '8px',
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {predictionResult.isCorrect ? (
              <CheckCircle2 size={20} color="#10b981" />
            ) : (
              <XCircle size={20} color="#f43f5e" />
            )}
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: predictionResult.isCorrect ? '#10b981' : '#f43f5e'
              }}
            >
              {predictionResult.isCorrect ? 'Outstanding Prediction!' : 'Prediction Mismatch'}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '13px', color: '#e2e8f0', lineHeight: 1.6 }}>
            {predictionResult.evaluatedExplanation}
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '8px',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)'
            }}
          >
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>
              Want to see this happen step-by-step?
            </span>
            <button
              onClick={() => setActiveLessonTab('experiment')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: 'transparent',
                color: '#38bdf8',
                border: 'none',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <span>Explore in Interactive Experiment</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
