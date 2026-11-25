/**
 * CodeFlow Academy — Store and Progress Persistence Tests
 * 
 * Verifies Zustand store actions, lesson selection, experiment stepping,
 * prediction evaluations, quiz grading, and localStorage persistence.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useAcademyStore } from '../../src/store/academyStore.js';
import { ALL_LESSONS } from '../../src/academy/curriculum.js';

describe('CodeFlow Academy — Store & Progress Management', () => {
  beforeEach(() => {
    // Reset state before each test
    useAcademyStore.getState().resetProgress();
  });

  it('should initialize with default state and recommended lesson', () => {
    const state = useAcademyStore.getState();
    expect(state.view).toBe('home');
    expect(state.currentLessonId).toBe('foundations-1');
    expect(state.lessonCode).toBeTruthy();
    expect(state.progress.completedLessonIds).toHaveLength(0);

    const recommended = state.getRecommendedLesson();
    expect(recommended.id).toBe('foundations-1');
  });

  it('should navigate between lessons and learning paths', () => {
    const store = useAcademyStore.getState();

    store.selectLesson('control-flow-1');
    expect(useAcademyStore.getState().currentLessonId).toBe('control-flow-1');
    expect(useAcademyStore.getState().currentPathId).toBe('control-flow');
    expect(useAcademyStore.getState().view).toBe('lesson');

    // Next lesson
    useAcademyStore.getState().nextLesson();
    expect(useAcademyStore.getState().currentLessonId).toBe('control-flow-2');

    // Previous lesson
    useAcademyStore.getState().previousLesson();
    expect(useAcademyStore.getState().currentLessonId).toBe('control-flow-1');
  });

  it('should permit modifying code and resetting back to lesson starter', () => {
    const store = useAcademyStore.getState();
    store.selectLesson('foundations-1');

    const starterCode = ALL_LESSONS[0].starterCode;
    expect(useAcademyStore.getState().lessonCode).toBe(starterCode);

    useAcademyStore.getState().setLessonCode('let custom = 123;');
    expect(useAcademyStore.getState().lessonCode).toBe('let custom = 123;');

    useAcademyStore.getState().resetLessonCode();
    expect(useAcademyStore.getState().lessonCode).toBe(starterCode);
  });

  it('should execute lesson experiment and step through timeline', async () => {
    const store = useAcademyStore.getState();
    store.selectLesson('foundations-1');

    await useAcademyStore.getState().runLessonCode();

    const stateAfterRun = useAcademyStore.getState();
    expect(stateAfterRun.session).not.toBeNull();
    expect(stateAfterRun.totalSteps).toBeGreaterThan(0);
    expect(stateAfterRun.status).toBe('ready');

    const lastStep = stateAfterRun.currentStep;
    expect(lastStep).toBe(stateAfterRun.totalSteps - 1);

    // Step backward from the end
    useAcademyStore.getState().stepBackward();
    expect(useAcademyStore.getState().currentStep).toBe(lastStep - 1);

    // Step forward back to the end
    useAcademyStore.getState().stepForward();
    expect(useAcademyStore.getState().currentStep).toBe(lastStep);

    useAcademyStore.getState().resetExperiment();
    expect(useAcademyStore.getState().session).toBeNull();
  });

  it('should submit prediction and record progress', () => {
    const store = useAcademyStore.getState();
    store.selectLesson('foundations-1');

    const lesson = ALL_LESSONS[0];
    const correctOptId = lesson.prediction.correctOptionId;

    store.selectPredictionOption(correctOptId);
    expect(useAcademyStore.getState().selectedPredictionOptionId).toBe(correctOptId);

    store.submitPrediction();

    const state = useAcademyStore.getState();
    expect(state.predictionResult).not.toBeNull();
    expect(state.predictionResult?.isCorrect).toBe(true);

    const savedPred = state.progress.predictions[lesson.prediction.id];
    expect(savedPred).toBeDefined();
    expect(savedPred.answered).toBe(true);
    expect(savedPred.isCorrect).toBe(true);
    expect(savedPred.attempts).toBe(1);
  });

  it('should grade quiz, mark lesson complete upon passing, and track path completion', () => {
    const store = useAcademyStore.getState();
    store.selectLesson('foundations-1');

    const lesson = ALL_LESSONS[0];

    // Select correct answers for all quiz questions
    for (const q of lesson.quiz) {
      useAcademyStore.getState().selectQuizAnswer(q.id, q.correctOptionId);
    }

    useAcademyStore.getState().submitQuiz();

    const state = useAcademyStore.getState();
    expect(state.quizSubmitted).toBe(true);
    expect(state.quizScore).toBe(lesson.quiz.length);
    expect(state.isLessonCompleted('foundations-1')).toBe(true);

    // Complete the remaining lessons in Foundations path
    useAcademyStore.getState().markLessonComplete('foundations-2');
    useAcademyStore.getState().markLessonComplete('foundations-3');
    useAcademyStore.getState().markLessonComplete('foundations-4');

    expect(useAcademyStore.getState().isPathCompleted('foundations')).toBe(true);
    expect(useAcademyStore.getState().getPathProgressPercentage('foundations')).toBe(100);
    expect(useAcademyStore.getState().getOverallProgressPercentage()).toBe(25); // 4 / 16 = 25%
  });

  it('should reset all progress when resetProgress is called', () => {
    useAcademyStore.getState().markLessonComplete('foundations-1');
    expect(useAcademyStore.getState().isLessonCompleted('foundations-1')).toBe(true);

    useAcademyStore.getState().resetProgress();
    expect(useAcademyStore.getState().isLessonCompleted('foundations-1')).toBe(false);
    expect(useAcademyStore.getState().progress.completedLessonIds).toHaveLength(0);
  });
});
