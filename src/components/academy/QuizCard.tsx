/**
 * CodeFlow Academy — Knowledge Check Quiz Component
 * 
 * Interactive quiz with immediate pedagogical feedback, answer explanations,
 * scoring, retry mechanism, and lesson completion hooks.
 */

import React from 'react';
import { useAcademyStore } from '../../store/academyStore.js';
import { getLessonById } from '../../academy/curriculum.js';
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  ArrowRight
} from 'lucide-react';

export const QuizCard: React.FC = () => {
  const currentLessonId = useAcademyStore((s) => s.currentLessonId);
  const quizAnswers = useAcademyStore((s) => s.quizAnswers);
  const quizSubmitted = useAcademyStore((s) => s.quizSubmitted);
  const quizScore = useAcademyStore((s) => s.quizScore);
  const selectQuizAnswer = useAcademyStore((s) => s.selectQuizAnswer);
  const submitQuiz = useAcademyStore((s) => s.submitQuiz);
  const resetQuiz = useAcademyStore((s) => s.resetQuiz);
  const nextLesson = useAcademyStore((s) => s.nextLesson);

  const lesson = getLessonById(currentLessonId);
  if (!lesson) return null;

  const totalQuestions = lesson.quiz.length;
  const allAnswered = lesson.quiz.every((q) => Boolean(quizAnswers[q.id]));
  const passed = quizScore >= Math.ceil(totalQuestions * 0.5);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        maxWidth: '850px',
        margin: '0 auto',
        padding: '20px 0'
      }}
    >
      {/* Quiz Header */}
      <div
        style={{
          backgroundColor: '#0f172a',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'rgba(168, 85, 247, 0.15)',
              border: '1px solid rgba(168, 85, 247, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <HelpCircle size={18} color="#a855f7" />
          </div>
          <div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#a855f7',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}
            >
              Knowledge Check
            </span>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#f1f5f9', margin: 0 }}>
              Test your understanding of {lesson.title}
            </h3>
          </div>
        </div>

        {quizSubmitted && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: passed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
              border: `1px solid ${passed ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
              borderRadius: '6px',
              padding: '6px 12px'
            }}
          >
            <Award size={15} color={passed ? '#10b981' : '#f43f5e'} />
            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: passed ? '#10b981' : '#f43f5e'
              }}
            >
              Score: {quizScore} / {totalQuestions} ({Math.round((quizScore / totalQuestions) * 100)}%)
            </span>
          </div>
        )}
      </div>

      {/* Questions List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {lesson.quiz.map((q, index) => {
          const selectedOptionId = quizAnswers[q.id];

          return (
            <div
              key={q.id}
              style={{
                backgroundColor: '#0a0e17',
                border: '1px solid #1e293b',
                borderRadius: '8px',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#94a3b8',
                    backgroundColor: '#1e293b',
                    padding: '2px 7px',
                    borderRadius: '4px'
                  }}
                >
                  Q{index + 1}
                </span>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>
                  {q.question}
                </span>
              </div>

              {q.codeSnippet && (
                <pre
                  style={{
                    margin: 0,
                    padding: '10px 14px',
                    backgroundColor: '#111827',
                    border: '1px solid #1f2937',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#38bdf8',
                    fontFamily: 'monospace'
                  }}
                >
                  <code>{q.codeSnippet}</code>
                </pre>
              )}

              {/* Options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {q.options.map((opt) => {
                  const isSelected = selectedOptionId === opt.id;
                  const isCorrectAnswer = opt.id === q.correctOptionId;

                  let borderColor = '#1e293b';
                  let bgColor = '#0f172a';

                  if (quizSubmitted) {
                    if (isCorrectAnswer) {
                      borderColor = '#10b981';
                      bgColor = 'rgba(16, 185, 129, 0.1)';
                    } else if (isSelected && !isCorrectAnswer) {
                      borderColor = '#f43f5e';
                      bgColor = 'rgba(244, 63, 94, 0.1)';
                    }
                  } else if (isSelected) {
                    borderColor = '#a855f7';
                    bgColor = 'rgba(168, 85, 247, 0.12)';
                  }

                  return (
                    <div
                      key={opt.id}
                      onClick={() => {
                        if (!quizSubmitted) {
                          selectQuizAnswer(q.id, opt.id);
                        }
                      }}
                      style={{
                        backgroundColor: bgColor,
                        border: `1.5px solid ${borderColor}`,
                        borderRadius: '6px',
                        padding: '12px 14px',
                        cursor: quizSubmitted ? 'default' : 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '18px',
                              height: '18px',
                              borderRadius: '50%',
                              border: `2px solid ${isSelected ? (quizSubmitted ? (isCorrectAnswer ? '#10b981' : '#f43f5e') : '#a855f7') : '#475569'}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: isSelected ? (quizSubmitted ? (isCorrectAnswer ? '#10b981' : '#f43f5e') : '#a855f7') : 'transparent'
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
                          <span style={{ fontSize: '13px', color: isSelected ? '#ffffff' : '#cbd5e1' }}>
                            {opt.text}
                          </span>
                        </div>

                        {quizSubmitted && isCorrectAnswer && (
                          <CheckCircle2 size={15} color="#10b981" />
                        )}

                        {quizSubmitted && isSelected && !isCorrectAnswer && (
                          <XCircle size={15} color="#f43f5e" />
                        )}
                      </div>

                      {quizSubmitted && (
                        <div
                          style={{
                            fontSize: '11px',
                            color: isCorrectAnswer ? '#10b981' : (isSelected ? '#f43f5e' : '#64748b'),
                            paddingLeft: '28px',
                            lineHeight: 1.4
                          }}
                        >
                          {opt.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '10px' }}>
        {!quizSubmitted ? (
          <button
            onClick={submitQuiz}
            disabled={!allAnswered}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: allAnswered ? '#a855f7' : '#1e293b',
              color: allAnswered ? '#ffffff' : '#64748b',
              border: 'none',
              borderRadius: '6px',
              padding: '10px 20px',
              fontWeight: 600,
              fontSize: '13px',
              cursor: allAnswered ? 'pointer' : 'not-allowed',
              transition: 'background-color 0.15s ease'
            }}
          >
            <span>Submit Quiz Answers</span>
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={resetQuiz}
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
              <span>Retry Quiz</span>
            </button>

            {passed && (
              <button
                onClick={nextLesson}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '8px 18px',
                  fontWeight: 600,
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                <span>Continue to Next Lesson</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
