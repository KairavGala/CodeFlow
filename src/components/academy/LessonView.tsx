/**
 * CodeFlow Academy — Lesson Container Component
 * 
 * Houses concept explanations, interactive experiments, prediction challenges,
 * and knowledge check quizzes in a unified educational layout.
 */

import React from 'react';
import { useAcademyStore, LessonTab } from '../../store/academyStore.js';
import { getLessonById, getPathById, getNextLesson, getPreviousLesson } from '../../academy/curriculum.js';
import { PredictionCard } from './PredictionCard.js';
import { QuizCard } from './QuizCard.js';
import { LessonExperiment } from './LessonExperiment.js';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Code2,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lightbulb,
  Check
} from 'lucide-react';

function renderInlineStyles(text: string): React.ReactNode[] {
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = text.split(regex);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} style={{ color: '#f1f5f9', fontWeight: 700 }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          style={{
            backgroundColor: '#1e293b',
            color: '#38bdf8',
            padding: '2px 6px',
            borderRadius: '4px',
            fontSize: '12px',
            fontFamily: 'var(--font-mono, monospace)'
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function renderFormattedMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} style={{ height: '4px' }} />;
        }
        if (trimmed.startsWith('- ')) {
          return (
            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', paddingLeft: '8px' }}>
              <span style={{ color: '#38bdf8', fontSize: '14px', lineHeight: 1.5 }}>•</span>
              <span style={{ flex: 1, fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6 }}>
                {renderInlineStyles(trimmed.slice(2))}
              </span>
            </div>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <div
              key={idx}
              style={{
                backgroundColor: 'rgba(2, 132, 199, 0.1)',
                borderLeft: '3px solid #0284c7',
                padding: '8px 12px',
                borderRadius: '0 6px 6px 0',
                fontSize: '12.5px',
                color: '#e2e8f0',
                lineHeight: 1.5
              }}
            >
              {renderInlineStyles(trimmed.slice(2))}
            </div>
          );
        }
        return (
          <p key={idx} style={{ margin: 0, fontSize: '13.5px', color: '#cbd5e1', lineHeight: 1.7 }}>
            {renderInlineStyles(line)}
          </p>
        );
      })}
    </div>
  );
}

export const LessonView: React.FC = () => {
  const currentLessonId = useAcademyStore((s) => s.currentLessonId);
  const activeTab = useAcademyStore((s) => s.activeLessonTab);
  const setActiveTab = useAcademyStore((s) => s.setActiveLessonTab);
  const setView = useAcademyStore((s) => s.setView);
  const nextLesson = useAcademyStore((s) => s.nextLesson);
  const previousLesson = useAcademyStore((s) => s.previousLesson);
  const markLessonComplete = useAcademyStore((s) => s.markLessonComplete);
  const isLessonCompleted = useAcademyStore((s) => s.isLessonCompleted(currentLessonId));

  const lesson = getLessonById(currentLessonId);
  if (!lesson) return null;

  const path = getPathById(lesson.pathId);
  const prevLesson = getPreviousLesson(currentLessonId);
  const nextLessonObj = getNextLesson(currentLessonId);

  const TABS: Array<{ id: LessonTab; label: string; icon: React.ReactNode }> = [
    { id: 'learn', label: '1. Guide', icon: <BookOpen size={14} /> },
    { id: 'experiment', label: '2. Experiment', icon: <Code2 size={14} /> },
    { id: 'prediction', label: '3. Predict', icon: <Sparkles size={14} /> },
    { id: 'quiz', label: '4. Quiz', icon: <HelpCircle size={14} /> }
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        overflow: 'hidden',
        backgroundColor: '#0a0e17'
      }}
    >
      {/* Lesson Header Navigation */}
      <div
        style={{
          height: '56px',
          backgroundColor: '#0f172a',
          borderBottom: '1px solid #1e293b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          flexShrink: 0,
          gap: '16px'
        }}
      >
        {/* Left: Back to Academy & Lesson Identity */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={() => setView('home')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#1e293b',
              color: '#94a3b8',
              border: 'none',
              borderRadius: '6px',
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 500,
              cursor: 'pointer'
            }}
            title="Return to Academy Home"
          >
            <ArrowLeft size={14} />
            <span>Academy</span>
          </button>

          <div style={{ width: '1px', height: '24px', backgroundColor: '#1e293b' }} />

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11px', color: path?.color || '#38bdf8', fontWeight: 600 }}>
                {path?.title}
              </span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>•</span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>
                Lesson {lesson.order} of {path?.lessonIds.length}
              </span>
            </div>
            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#f1f5f9', margin: 0 }}>
              {lesson.title}
            </h2>
          </div>
        </div>

        {/* Center: Educational Workflow Tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#070b12',
            padding: '3px',
            borderRadius: '8px',
            border: '1px solid #1e293b',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            flexShrink: 1
          }}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                title={tab.label}
                aria-label={tab.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  fontSize: '12px',
                  fontWeight: 600,
                  backgroundColor: isActive ? '#0284c7' : 'transparent',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                {tab.icon}
                <span className="lesson-tab-text">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Completion Badge & Prev/Next Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Mark Complete Checkbox / Button */}
          <button
            onClick={() => markLessonComplete()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: isLessonCompleted ? 'rgba(16, 185, 129, 0.15)' : '#1e293b',
              color: isLessonCompleted ? '#10b981' : '#cbd5e1',
              border: `1px solid ${isLessonCompleted ? 'rgba(16, 185, 129, 0.3)' : '#334155'}`,
              borderRadius: '6px',
              padding: '6px 12px',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <CheckCircle2 size={13} color={isLessonCompleted ? '#10b981' : '#94a3b8'} />
            <span>{isLessonCompleted ? 'Completed' : 'Mark Done'}</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              onClick={previousLesson}
              disabled={!prevLesson}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                backgroundColor: '#1e293b',
                color: prevLesson ? '#f1f5f9' : '#475569',
                border: '1px solid #334155',
                borderRadius: '6px',
                cursor: prevLesson ? 'pointer' : 'not-allowed'
              }}
              title={prevLesson ? `Previous: ${prevLesson.title}` : 'First lesson'}
            >
              <ChevronLeft size={16} />
            </button>

            <button
              onClick={nextLesson}
              disabled={!nextLessonObj}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                backgroundColor: '#1e293b',
                color: nextLessonObj ? '#f1f5f9' : '#475569',
                border: '1px solid #334155',
                borderRadius: '6px',
                cursor: nextLessonObj ? 'pointer' : 'not-allowed'
              }}
              title={nextLessonObj ? `Next: ${nextLessonObj.title}` : 'Last lesson'}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Tab Content Area */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: activeTab === 'experiment' ? 'hidden' : 'auto',
          padding: activeTab === 'experiment' ? '12px' : '24px 32px'
        }}
      >
        {/* TAB 1: LEARN (Concept & Guide) */}
        {activeTab === 'learn' && (
          <div style={{ maxWidth: '850px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Concept Introduction Hero */}
            <div
              style={{
                backgroundColor: '#0f172a',
                border: '1px solid #1e293b',
                borderRadius: '10px',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    backgroundColor: 'rgba(56, 189, 248, 0.1)',
                    color: '#38bdf8',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 600,
                    textTransform: 'uppercase'
                  }}
                >
                  {lesson.difficulty}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#64748b' }}>
                  <Clock size={12} />
                  <span>{lesson.estimatedMinutes} min estimated</span>
                </span>
              </div>

              <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#f1f5f9', margin: 0 }}>
                {lesson.title}
              </h1>

              <div style={{ margin: 0, fontSize: '14px', color: '#cbd5e1', lineHeight: 1.7 }}>
                {renderFormattedMarkdown(lesson.conceptIntro)}
              </div>
            </div>

            {/* Structured Explanation Sections */}
            {lesson.sections.map((section, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#0a0e17',
                  border: '1px solid #1e293b',
                  borderRadius: '10px',
                  padding: '22px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}
              >
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', margin: 0 }}>
                  {section.title}
                </h3>

                <div
                  style={{
                    fontSize: '13px',
                    color: '#cbd5e1',
                    lineHeight: 1.7
                  }}
                >
                  {renderFormattedMarkdown(section.content)}
                </div>

                {section.codeSnippet && (
                  <div
                    style={{
                      backgroundColor: '#060910',
                      border: '1px solid #1f2937',
                      borderRadius: '6px',
                      overflow: 'hidden'
                    }}
                  >
                    <pre
                      style={{
                        margin: 0,
                        padding: '14px 16px',
                        fontSize: '12.5px',
                        fontFamily: 'var(--font-mono, monospace)',
                        color: '#38bdf8',
                        lineHeight: 1.6,
                        overflowX: 'auto'
                      }}
                    >
                      <code>{section.codeSnippet}</code>
                    </pre>
                  </div>
                )}

                {section.callout && (
                  <div
                    style={{
                      backgroundColor: 'rgba(56, 189, 248, 0.08)',
                      border: '1px solid rgba(56, 189, 248, 0.25)',
                      borderRadius: '6px',
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px'
                    }}
                  >
                    <Lightbulb size={16} color="#38bdf8" style={{ marginTop: '2px', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: '#38bdf8', marginBottom: '2px' }}>
                        {section.callout.title}
                      </div>
                      <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>
                        {section.callout.text}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Common Mistake vs Good Code */}
            <div
              style={{
                backgroundColor: '#0f172a',
                border: '1px solid #1e293b',
                borderRadius: '10px',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={16} color="#f59e0b" />
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#f59e0b', margin: 0 }}>
                  Common Mistake: {lesson.commonMistake.title}
                </h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div
                  style={{
                    backgroundColor: 'rgba(244, 63, 94, 0.05)',
                    border: '1px solid rgba(244, 63, 94, 0.2)',
                    borderRadius: '6px',
                    padding: '12px'
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#f43f5e', marginBottom: '6px' }}>
                    ✕ What Beginners Often Write:
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      fontSize: '12px',
                      fontFamily: 'monospace',
                      color: '#fca5a5',
                      lineHeight: 1.5
                    }}
                  >
                    <code>{lesson.commonMistake.badCode}</code>
                  </pre>
                </div>

                <div
                  style={{
                    backgroundColor: 'rgba(16, 185, 129, 0.05)',
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                    borderRadius: '6px',
                    padding: '12px'
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#10b981', marginBottom: '6px' }}>
                    ✓ Recommended Approach:
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      fontSize: '12px',
                      fontFamily: 'monospace',
                      color: '#6ee7b7',
                      lineHeight: 1.5
                    }}
                  >
                    <code>{lesson.commonMistake.goodCode}</code>
                  </pre>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: 1.6 }}>
                {lesson.commonMistake.explanation}
              </p>
            </div>

            {/* Key Takeaways */}
            <div
              style={{
                backgroundColor: '#0a0e17',
                border: '1px solid #1e293b',
                borderRadius: '10px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}
            >
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9', margin: 0 }}>
                Key Takeaways
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {lesson.keyTakeaways.map((takeaway, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(16, 185, 129, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px'
                      }}
                    >
                      <Check size={11} color="#10b981" />
                    </div>
                    <span style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5 }}>
                      {takeaway}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Next Steps CTA */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 0 32px 0'
              }}
            >
              <button
                onClick={() => setActiveTab('experiment')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '10px 20px',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                <Code2 size={15} />
                <span>Next: Try Code Experiment</span>
              </button>

              <button
                onClick={() => setActiveTab('prediction')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#1e293b',
                  color: '#38bdf8',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: '6px',
                  padding: '10px 20px',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                <Sparkles size={15} />
                <span>Jump to Predict Challenge</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: CODE EXPERIMENT */}
        {activeTab === 'experiment' && <LessonExperiment />}

        {/* TAB 3: PREDICT OUTPUT */}
        {activeTab === 'prediction' && <PredictionCard />}

        {/* TAB 4: KNOWLEDGE QUIZ */}
        {activeTab === 'quiz' && <QuizCard />}
      </div>
    </div>
  );
};
