/**
 * CodeFlow Academy — Home Dashboard Component
 * 
 * Central hub for learning paths, progress metrics, recommended next lessons,
 * and structured JavaScript curriculum discovery.
 */

import React, { useState } from 'react';
import { useAcademyStore } from '../../store/academyStore.js';
import { LEARNING_PATHS, ALL_LESSONS, getLessonsByPath } from '../../academy/curriculum.js';
import {
  BookOpen,
  GraduationCap,
  Play,
  RotateCcw,
  CheckCircle2,
  Clock,
  Sparkles,
  Award,
  ChevronRight,
  GitBranch,
  Layers,
  Database,
  Box,
  Flame,
  ArrowRight
} from 'lucide-react';

export const AcademyHome: React.FC = () => {
  const selectLesson = useAcademyStore((s) => s.selectLesson);
  const selectPath = useAcademyStore((s) => s.selectPath);
  const progress = useAcademyStore((s) => s.progress);
  const resetProgress = useAcademyStore((s) => s.resetProgress);
  const getRecommendedLesson = useAcademyStore((s) => s.getRecommendedLesson);
  const getOverallPercentage = useAcademyStore((s) => s.getOverallProgressPercentage);
  const getPathPercentage = useAcademyStore((s) => s.getPathProgressPercentage);
  const isLessonDone = useAcademyStore((s) => s.isLessonCompleted);

  const [confirmReset, setConfirmReset] = useState(false);

  const recommended = getRecommendedLesson();
  const overallPercentage = getOverallPercentage();

  // Calculate prediction accuracy
  const predEntries = Object.values(progress.predictions);
  const totalPreds = predEntries.length;
  const correctPreds = predEntries.filter((p) => p.isCorrect).length;
  const predAccuracy = totalPreds > 0 ? Math.round((correctPreds / totalPreds) * 100) : 0;

  const renderPathIcon = (iconName: string, color: string) => {
    switch (iconName) {
      case 'GitBranch':
        return <GitBranch size={22} color={color} />;
      case 'Layers':
        return <Layers size={22} color={color} />;
      case 'Database':
        return <Database size={22} color={color} />;
      case 'Box':
      default:
        return <Box size={22} color={color} />;
    }
  };

  return (
    <div
      style={{
        height: '100%',
        width: '100%',
        overflowY: 'auto',
        backgroundColor: '#0a0e17',
        padding: '32px 40px'
      }}
    >
      <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>
        {/* Header Hero Banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #1e293b',
            paddingBottom: '24px'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <div
                style={{
                  backgroundColor: 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: '6px',
                  padding: '3px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <GraduationCap size={14} color="#38bdf8" />
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase' }}>
                  CodeFlow Academy
                </span>
              </div>
              <span style={{ fontSize: '12px', color: '#64748b' }}>
                Offline-Ready • Deterministic JavaScript Learning
              </span>
            </div>
            <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#f1f5f9', margin: 0, letterSpacing: '-0.02em' }}>
              Master JavaScript Through Execution
            </h1>
            <p style={{ margin: '6px 0 0 0', fontSize: '14px', color: '#94a3b8' }}>
              Understand variables, control flow, call stacks, and heap memory by predicting, executing, and seeing every step.
            </p>
          </div>

          {/* Reset Progress Action */}
          <div>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'transparent',
                  color: '#64748b',
                  border: '1px solid #1e293b',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
                title="Reset all lesson progress and quiz scores"
              >
                <RotateCcw size={12} />
                <span>Reset Progress</span>
              </button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', color: '#f43f5e' }}>Confirm reset?</span>
                <button
                  onClick={() => {
                    resetProgress();
                    setConfirmReset(false);
                  }}
                  style={{
                    backgroundColor: '#f43f5e',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Yes
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  style={{
                    backgroundColor: '#1e293b',
                    color: '#cbd5e1',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    fontSize: '11px',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Learning Progress & Recommended Next Lesson Banner */}
        <div
          className="academy-grid-responsive"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '16px'
          }}
        >
          {/* Progress Overview Card */}
          <div
            style={{
              backgroundColor: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: '10px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8' }}>
                  Overall Academy Completion
                </span>
                <span style={{ fontSize: '14px', fontWeight: 700, color: '#38bdf8' }}>
                  {overallPercentage}%
                </span>
              </div>
              <div
                style={{
                  height: '8px',
                  backgroundColor: '#1e293b',
                  borderRadius: '4px',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${overallPercentage}%`,
                    backgroundColor: '#0284c7',
                    borderRadius: '4px',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              <div style={{ backgroundColor: '#111827', padding: '10px', borderRadius: '6px' }}>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#f1f5f9' }}>
                  {progress.completedLessonIds.length} <span style={{ fontSize: '11px', color: '#64748b' }}>/ {ALL_LESSONS.length}</span>
                </div>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>Lessons Done</div>
              </div>

              <div style={{ backgroundColor: '#111827', padding: '10px', borderRadius: '6px' }}>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#10b981' }}>
                  {progress.completedPathIds.length} <span style={{ fontSize: '11px', color: '#64748b' }}>/ 4</span>
                </div>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>Paths Done</div>
              </div>

              <div style={{ backgroundColor: '#111827', padding: '10px', borderRadius: '6px' }}>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#a855f7' }}>
                  {predAccuracy}%
                </div>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>Prediction Acc.</div>
              </div>
            </div>
          </div>

          {/* Recommended Next Lesson Card */}
          <div
            style={{
              backgroundColor: 'rgba(2, 132, 199, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: '10px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <Flame size={14} color="#38bdf8" />
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase' }}>
                  Recommended Next Lesson
                </span>
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#f1f5f9', margin: '0 0 6px 0' }}>
                {recommended.title}
              </h3>
              <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5 }}>
                {recommended.description}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#94a3b8' }}>
                <Clock size={12} />
                <span>{recommended.estimatedMinutes} min estimated</span>
                <span>•</span>
                <span style={{ textTransform: 'capitalize' }}>{recommended.difficulty}</span>
              </div>

              <button
                onClick={() => selectLesson(recommended.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '8px 16px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease'
                }}
              >
                <span>Continue Lesson</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* Structured Learning Paths Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#f1f5f9', margin: 0 }}>
              Structured Learning Paths
            </h2>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              4 Tracks • 16 Interactive Lessons
            </span>
          </div>

          <div
            className="academy-grid-responsive"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '16px'
            }}
          >
            {LEARNING_PATHS.map((path) => {
              const pathLessons = getLessonsByPath(path.id);
              const pathPercent = getPathPercentage(path.id);
              const isPathDone = pathPercent === 100;

              return (
                <div
                  key={path.id}
                  style={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '10px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px'
                  }}
                >
                  {/* Path Header */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '8px',
                          backgroundColor: `${path.color}15`,
                          border: `1px solid ${path.color}35`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {renderPathIcon(path.iconName, path.color)}
                      </div>
                      <div>
                        <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f1f5f9', margin: 0 }}>
                          {path.title}
                        </h3>
                        <div style={{ fontSize: '11px', color: path.color, fontWeight: 500 }}>
                          {path.subtitle}
                        </div>
                      </div>
                    </div>

                    {isPathDone ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          backgroundColor: 'rgba(16, 185, 129, 0.15)',
                          color: '#10b981',
                          borderRadius: '4px',
                          padding: '3px 8px',
                          fontSize: '11px',
                          fontWeight: 700
                        }}
                      >
                        <CheckCircle2 size={12} />
                        <span>Completed</span>
                      </div>
                    ) : (
                      <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>
                        {pathPercent}%
                      </span>
                    )}
                  </div>

                  <p style={{ margin: 0, fontSize: '12.5px', color: '#94a3b8', lineHeight: 1.5 }}>
                    {path.description}
                  </p>

                  {/* Path Progress Bar */}
                  <div
                    style={{
                      height: '4px',
                      backgroundColor: '#1e293b',
                      borderRadius: '2px',
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${pathPercent}%`,
                        backgroundColor: path.color,
                        borderRadius: '2px',
                        transition: 'width 0.3s ease'
                      }}
                    />
                  </div>

                  {/* Lessons Inside Path */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {pathLessons.map((l) => {
                      const completed = isLessonDone(l.id);

                      return (
                        <div
                          key={l.id}
                          onClick={() => selectLesson(l.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            backgroundColor: '#0a0e17',
                            border: '1px solid #1e293b',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = path.color;
                            e.currentTarget.style.backgroundColor = '#111827';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = '#1e293b';
                            e.currentTarget.style.backgroundColor = '#0a0e17';
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div
                              style={{
                                width: '18px',
                                height: '18px',
                                borderRadius: '50%',
                                backgroundColor: completed ? 'rgba(16, 185, 129, 0.15)' : '#1e293b',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              {completed ? (
                                <CheckCircle2 size={12} color="#10b981" />
                              ) : (
                                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>
                                  {l.order}
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: '13px', fontWeight: 500, color: completed ? '#e2e8f0' : '#cbd5e1' }}>
                              {l.title}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '11px', color: '#64748b' }}>
                              {l.estimatedMinutes}m
                            </span>
                            <ChevronRight size={13} color="#475569" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
