/**
 * CodeFlow Academy — Zustand Store & LocalStorage Persistence
 * 
 * Manages academy navigation, active lesson state, interactive code experiments,
 * real-interpreter prediction challenges, quiz submissions, and user progress.
 */

import { create } from 'zustand';
import {
  AcademyProgress,
  LearningPathId,
  Lesson,
  PredictionSubmissionResult
} from '../academy/types.js';
import {
  ALL_LESSONS,
  LEARNING_PATHS,
  getLessonById,
  getLessonsByPath,
  getNextLesson,
  getPreviousLesson
} from '../academy/curriculum.js';
import { evaluatePrediction } from '../academy/predictionEvaluator.js';
import {
  createExecutionSession,
  ExecutionEvent,
  ExecutionSession,
  ExecutionSnapshot,
  PlaybackState
} from '../engine/index.js';

const STORAGE_KEY = 'codeflow_academy_progress';

const INITIAL_PROGRESS: AcademyProgress = {
  completedLessonIds: [],
  completedPathIds: [],
  predictions: {},
  quizResults: {},
  lastActiveLessonId: ALL_LESSONS[0]?.id || null
};

function loadStoredProgress(): AcademyProgress {
  if (typeof window === 'undefined') return INITIAL_PROGRESS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
      completedPathIds: Array.isArray(parsed.completedPathIds) ? parsed.completedPathIds : [],
      predictions: parsed.predictions || {},
      quizResults: parsed.quizResults || {},
      lastActiveLessonId: parsed.lastActiveLessonId || ALL_LESSONS[0]?.id || null
    };
  } catch (e) {
    console.warn('Failed to parse academy progress from localStorage:', e);
    return INITIAL_PROGRESS;
  }
}

function saveProgressToStorage(progress: AcademyProgress) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    console.warn('Failed to save academy progress to localStorage:', e);
  }
}

export type AcademyView = 'home' | 'lesson';
export type LessonTab = 'learn' | 'experiment' | 'prediction' | 'quiz';

export interface AcademyState {
  // Navigation
  view: AcademyView;
  currentPathId: LearningPathId;
  currentLessonId: string;
  activeLessonTab: LessonTab;
  setView: (view: AcademyView) => void;
  selectPath: (pathId: LearningPathId) => void;
  selectLesson: (lessonId: string) => void;
  nextLesson: () => void;
  previousLesson: () => void;
  setActiveLessonTab: (tab: LessonTab) => void;

  // Lesson Code Experiment State
  lessonCode: string;
  setLessonCode: (code: string) => void;
  resetLessonCode: () => void;

  // Experiment Execution
  session: ExecutionSession | null;
  isExecuting: boolean;
  status: 'idle' | 'executing' | 'ready' | 'error';
  currentStep: number;
  totalSteps: number;
  currentSnapshot: ExecutionSnapshot | null;
  currentEvent: ExecutionEvent | null;
  runLessonCode: () => Promise<void>;
  stepForward: () => void;
  stepBackward: () => void;
  jumpToStep: (step: number) => void;
  resetExperiment: () => void;

  // Prediction Challenge State
  selectedPredictionOptionId: string | null;
  predictionResult: PredictionSubmissionResult | null;
  isEvaluatingPrediction: boolean;
  selectPredictionOption: (optionId: string) => void;
  submitPrediction: () => void;
  resetPrediction: () => void;

  // Quiz State
  quizAnswers: Record<string, string>; // questionId -> optionId
  quizSubmitted: boolean;
  quizScore: number;
  selectQuizAnswer: (questionId: string, optionId: string) => void;
  submitQuiz: () => void;
  resetQuiz: () => void;

  // Progress Tracking & Persistence
  progress: AcademyProgress;
  markLessonComplete: (lessonId?: string) => void;
  resetProgress: () => void;

  // Selectors / Helpers
  getRecommendedLesson: () => Lesson;
  isLessonCompleted: (lessonId: string) => boolean;
  isPathCompleted: (pathId: LearningPathId) => boolean;
  getPathProgressPercentage: (pathId: LearningPathId) => number;
  getOverallProgressPercentage: () => number;
}

let activePlaybackSub: (() => void) | null = null;

export const useAcademyStore = create<AcademyState>((set, get) => {
  const initialProg = loadStoredProgress();
  const initialLesson = (initialProg.lastActiveLessonId && getLessonById(initialProg.lastActiveLessonId))
    ? getLessonById(initialProg.lastActiveLessonId)!
    : ALL_LESSONS[0];

  return {
    view: 'home',
    currentPathId: initialLesson.pathId,
    currentLessonId: initialLesson.id,
    activeLessonTab: 'learn',

    setView: (view) => set({ view }),

    selectPath: (pathId) => {
      const pathLessons = ALL_LESSONS.filter((l) => l.pathId === pathId);
      const firstLesson = pathLessons[0] || ALL_LESSONS[0];
      get().selectLesson(firstLesson.id);
    },

    selectLesson: (lessonId) => {
      const lesson = getLessonById(lessonId);
      if (!lesson) return;

      const { resetExperiment, resetPrediction, resetQuiz } = get();
      resetExperiment();
      resetPrediction();
      resetQuiz();

      // Check existing progress for quiz/prediction
      const currentProgress = get().progress;
      const existingPred = currentProgress.predictions[lesson.prediction.id];
      const existingQuiz = currentProgress.quizResults[lesson.id];

      const newProg: AcademyProgress = {
        ...currentProgress,
        lastActiveLessonId: lesson.id
      };
      saveProgressToStorage(newProg);

      set({
        view: 'lesson',
        currentPathId: lesson.pathId,
        currentLessonId: lesson.id,
        lessonCode: lesson.starterCode,
        activeLessonTab: 'learn',
        progress: newProg,
        selectedPredictionOptionId: existingPred ? existingPred.selectedOptionId : null,
        predictionResult: existingPred
          ? {
              isCorrect: existingPred.isCorrect,
              selectedOptionId: existingPred.selectedOptionId,
              actualRuntimeValue: null,
              evaluatedExplanation: existingPred.isCorrect
                ? `Previous result: Correct! ${lesson.prediction.explanation}`
                : `Previous result: Incorrect. ${lesson.prediction.explanation}`
            }
          : null,
        quizAnswers: existingQuiz ? existingQuiz.selectedAnswers : {},
        quizSubmitted: existingQuiz ? existingQuiz.completed : false,
        quizScore: existingQuiz ? existingQuiz.score : 0
      });
    },

    nextLesson: () => {
      const { currentLessonId, selectLesson } = get();
      const next = getNextLesson(currentLessonId);
      if (next) {
        selectLesson(next.id);
      }
    },

    previousLesson: () => {
      const { currentLessonId, selectLesson } = get();
      const prev = getPreviousLesson(currentLessonId);
      if (prev) {
        selectLesson(prev.id);
      }
    },

    setActiveLessonTab: (tab) => set({ activeLessonTab: tab }),

    // Lesson Code Experiment State
    lessonCode: initialLesson.starterCode,
    setLessonCode: (code) => set({ lessonCode: code }),
    resetLessonCode: () => {
      const lesson = getLessonById(get().currentLessonId);
      if (lesson) {
        get().resetExperiment();
        set({ lessonCode: lesson.starterCode });
      }
    },

    // Experiment Execution
    session: null,
    isExecuting: false,
    status: 'idle',
    currentStep: 0,
    totalSteps: 0,
    currentSnapshot: null,
    currentEvent: null,

    runLessonCode: async () => {
      const { lessonCode, resetExperiment } = get();
      resetExperiment();

      set({ isExecuting: true, status: 'executing' });

      try {
        const session = createExecutionSession(lessonCode);

        activePlaybackSub = session.playback.subscribe((state: PlaybackState) => {
          set({
            currentStep: state.stepIndex,
            totalSteps: state.totalSteps,
            currentSnapshot: state.currentSnapshot,
            currentEvent: state.currentEvent
          });
        });

        if (session.result.success) {
          session.playback.lastStep();
          set({
            session,
            isExecuting: false,
            status: 'ready'
          });
        } else {
          session.playback.lastStep();
          set({
            session,
            isExecuting: false,
            status: 'error'
          });
        }
      } catch (err: any) {
        set({
          session: null,
          isExecuting: false,
          status: 'error'
        });
      }
    },

    stepForward: () => {
      const { session } = get();
      session?.playback.nextStep();
    },

    stepBackward: () => {
      const { session } = get();
      session?.playback.previousStep();
    },

    jumpToStep: (step: number) => {
      const { session } = get();
      session?.playback.jumpToStep(step);
    },

    resetExperiment: () => {
      const { session } = get();
      if (session) {
        session.dispose();
      }
      if (activePlaybackSub) {
        activePlaybackSub();
        activePlaybackSub = null;
      }
      set({
        session: null,
        isExecuting: false,
        status: 'idle',
        currentStep: 0,
        totalSteps: 0,
        currentSnapshot: null,
        currentEvent: null
      });
    },

    // Prediction Challenge State
    selectedPredictionOptionId: null,
    predictionResult: null,
    isEvaluatingPrediction: false,

    selectPredictionOption: (optionId) => {
      set({ selectedPredictionOptionId: optionId });
    },

    submitPrediction: () => {
      const { currentLessonId, selectedPredictionOptionId, progress } = get();
      if (!selectedPredictionOptionId) return;

      const lesson = getLessonById(currentLessonId);
      if (!lesson) return;

      set({ isEvaluatingPrediction: true });

      // Evaluate using the real M2/M3 interpreter
      const result = evaluatePrediction(lesson.prediction, selectedPredictionOptionId);

      const existingAttempts = progress.predictions[lesson.prediction.id]?.attempts || 0;
      const updatedPredictions = {
        ...progress.predictions,
        [lesson.prediction.id]: {
          answered: true,
          selectedOptionId: selectedPredictionOptionId,
          isCorrect: result.isCorrect,
          attempts: existingAttempts + 1,
          timestamp: Date.now()
        }
      };

      const updatedProgress: AcademyProgress = {
        ...progress,
        predictions: updatedPredictions
      };

      saveProgressToStorage(updatedProgress);

      set({
        isEvaluatingPrediction: false,
        predictionResult: result,
        progress: updatedProgress
      });
    },

    resetPrediction: () => {
      set({
        selectedPredictionOptionId: null,
        predictionResult: null,
        isEvaluatingPrediction: false
      });
    },

    // Quiz State
    quizAnswers: {},
    quizSubmitted: false,
    quizScore: 0,

    selectQuizAnswer: (questionId, optionId) => {
      set((state) => ({
        quizAnswers: { ...state.quizAnswers, [questionId]: optionId }
      }));
    },

    submitQuiz: () => {
      const { currentLessonId, quizAnswers, progress } = get();
      const lesson = getLessonById(currentLessonId);
      if (!lesson) return;

      let score = 0;
      for (const q of lesson.quiz) {
        if (quizAnswers[q.id] === q.correctOptionId) {
          score++;
        }
      }

      const total = lesson.quiz.length;
      const passed = score >= Math.ceil(total * 0.5);

      const updatedQuizResults = {
        ...progress.quizResults,
        [lesson.id]: {
          completed: true,
          score,
          total,
          selectedAnswers: { ...quizAnswers }
        }
      };

      let updatedCompletedLessons = [...progress.completedLessonIds];
      if (passed && !updatedCompletedLessons.includes(lesson.id)) {
        updatedCompletedLessons.push(lesson.id);
      }

      // Check if current path is now fully completed
      const pathLessonIds = lesson.pathId ? getLessonsByPath(lesson.pathId).map((l) => l.id) : [];
      const allPathLessonsDone = pathLessonIds.length > 0 && pathLessonIds.every((id) => updatedCompletedLessons.includes(id));
      let updatedCompletedPaths = [...progress.completedPathIds];
      if (allPathLessonsDone && !updatedCompletedPaths.includes(lesson.pathId)) {
        updatedCompletedPaths.push(lesson.pathId);
      }

      const updatedProgress: AcademyProgress = {
        ...progress,
        quizResults: updatedQuizResults,
        completedLessonIds: updatedCompletedLessons,
        completedPathIds: updatedCompletedPaths
      };

      saveProgressToStorage(updatedProgress);

      set({
        quizSubmitted: true,
        quizScore: score,
        progress: updatedProgress
      });
    },

    resetQuiz: () => {
      set({
        quizAnswers: {},
        quizSubmitted: false,
        quizScore: 0
      });
    },

    // Progress Tracking & Persistence
    progress: initialProg,

    markLessonComplete: (lessonId) => {
      const targetId = lessonId || get().currentLessonId;
      const { progress } = get();
      if (progress.completedLessonIds.includes(targetId)) return;

      const updatedCompleted = [...progress.completedLessonIds, targetId];
      const targetLesson = getLessonById(targetId);
      let updatedPaths = [...progress.completedPathIds];

      if (targetLesson) {
        const pathLessons = getLessonsByPath(targetLesson.pathId).map((l) => l.id);
        if (pathLessons.every((id) => updatedCompleted.includes(id))) {
          if (!updatedPaths.includes(targetLesson.pathId)) {
            updatedPaths.push(targetLesson.pathId);
          }
        }
      }

      const updatedProgress: AcademyProgress = {
        ...progress,
        completedLessonIds: updatedCompleted,
        completedPathIds: updatedPaths
      };

      saveProgressToStorage(updatedProgress);
      set({ progress: updatedProgress });
    },

    resetProgress: () => {
      saveProgressToStorage(INITIAL_PROGRESS);
      set({
        progress: INITIAL_PROGRESS,
        selectedPredictionOptionId: null,
        predictionResult: null,
        quizAnswers: {},
        quizSubmitted: false,
        quizScore: 0
      });
    },

    // Selectors
    getRecommendedLesson: () => {
      const { progress } = get();
      for (const lesson of ALL_LESSONS) {
        if (!progress.completedLessonIds.includes(lesson.id)) {
          return lesson;
        }
      }
      return ALL_LESSONS[0];
    },

    isLessonCompleted: (lessonId) => {
      return get().progress.completedLessonIds.includes(lessonId);
    },

    isPathCompleted: (pathId) => {
      return get().progress.completedPathIds.includes(pathId);
    },

    getPathProgressPercentage: (pathId) => {
      const { progress } = get();
      const pathLessons = getLessonsByPath(pathId);
      if (pathLessons.length === 0) return 0;
      const completedCount = pathLessons.filter((l) => progress.completedLessonIds.includes(l.id)).length;
      return Math.round((completedCount / pathLessons.length) * 100);
    },

    getOverallProgressPercentage: () => {
      const { progress } = get();
      if (ALL_LESSONS.length === 0) return 0;
      return Math.round((progress.completedLessonIds.length / ALL_LESSONS.length) * 100);
    }
  };
});
