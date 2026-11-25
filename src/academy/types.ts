/**
 * CodeFlow Academy — Types and Interfaces
 * 
 * Formal data models for Learning Paths, Lessons, Interactive Experiments,
 * Real-Interpreter Prediction Challenges, Quizzes, and Progress Tracking.
 */

export type LearningPathId = 'foundations' | 'control-flow' | 'functions' | 'data-structures';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type PredictionChallengeType =
  | 'variable_value'
  | 'branch_taken'
  | 'loop_iterations'
  | 'return_value'
  | 'console_output'
  | 'reference_equality';

export interface PredictionOption {
  id: string;
  label: string;
  value: any;
  explanation: string;
}

export interface PredictionChallenge {
  id: string;
  type: PredictionChallengeType;
  prompt: string;
  code: string;
  options: PredictionOption[];
  correctOptionId: string;
  targetVariable?: string;
  targetFunction?: string;
  targetHeapCheck?: { var1: string; var2: string };
  explanation: string;
}

export interface QuizOption {
  id: string;
  text: string;
  explanation: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  codeSnippet?: string;
  options: QuizOption[];
  correctOptionId: string;
}

export interface LessonSection {
  title: string;
  content: string;
  codeSnippet?: string;
  callout?: {
    type: 'tip' | 'warning' | 'info';
    title: string;
    text: string;
  };
}

export interface CommonMistake {
  title: string;
  badCode: string;
  goodCode: string;
  explanation: string;
}

export interface Lesson {
  id: string;
  pathId: LearningPathId;
  title: string;
  description: string;
  order: number;
  estimatedMinutes: number;
  difficulty: DifficultyLevel;
  conceptIntro: string;
  sections: LessonSection[];
  starterCode: string;
  visualFocus: 'control-flow' | 'call-stack' | 'heap' | 'variables' | 'studio';
  commonMistake: CommonMistake;
  keyTakeaways: string[];
  prediction: PredictionChallenge;
  quiz: QuizQuestion[];
}

export interface LearningPath {
  id: LearningPathId;
  title: string;
  subtitle: string;
  description: string;
  iconName: string;
  color: string;
  bgGradient: string;
  lessonIds: string[];
}

export interface PredictionSubmissionResult {
  isCorrect: boolean;
  selectedOptionId: string;
  actualRuntimeValue: any;
  evaluatedExplanation: string;
}

export interface AcademyProgress {
  completedLessonIds: string[];
  completedPathIds: string[];
  predictions: Record<
    string,
    {
      answered: boolean;
      selectedOptionId: string;
      isCorrect: boolean;
      attempts: number;
      timestamp: number;
    }
  >;
  quizResults: Record<
    string,
    {
      completed: boolean;
      score: number;
      total: number;
      selectedAnswers: Record<string, string>;
    }
  >;
  lastActiveLessonId: string | null;
}
