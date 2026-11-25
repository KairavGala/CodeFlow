/**
 * CodeFlow Academy — Curriculum Integrity Tests
 * 
 * Verifies that all learning paths, lessons, starter code snippets,
 * prediction challenges, and quizzes are 100% valid and execute cleanly
 * against CodeFlow's AST interpreter without unsupported syntax.
 */

import { describe, it, expect } from 'vitest';
import {
  LEARNING_PATHS,
  ALL_LESSONS,
  getLessonById,
  getPathById,
  getLessonsByPath,
  getNextLesson,
  getPreviousLesson
} from '../../src/academy/curriculum.js';
import { createInterpreter } from '../../src/engine/index.js';

describe('CodeFlow Academy — Curriculum Integrity', () => {
  it('should define all 4 structured learning paths', () => {
    expect(LEARNING_PATHS).toHaveLength(4);

    const pathIds = LEARNING_PATHS.map((p) => p.id);
    expect(pathIds).toContain('foundations');
    expect(pathIds).toContain('control-flow');
    expect(pathIds).toContain('functions');
    expect(pathIds).toContain('data-structures');

    for (const path of LEARNING_PATHS) {
      expect(path.title).toBeTruthy();
      expect(path.description).toBeTruthy();
      expect(path.color).toBeTruthy();
      expect(path.lessonIds.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('should contain 16 well-structured lessons across all paths', () => {
    expect(ALL_LESSONS).toHaveLength(16);

    for (const lesson of ALL_LESSONS) {
      expect(lesson.id).toBeTruthy();
      expect(lesson.title).toBeTruthy();
      expect(lesson.description).toBeTruthy();
      expect(lesson.conceptIntro).toBeTruthy();
      expect(lesson.sections.length).toBeGreaterThanOrEqual(1);
      expect(lesson.starterCode).toBeTruthy();
      expect(lesson.commonMistake).toBeDefined();
      expect(lesson.commonMistake.badCode).toBeTruthy();
      expect(lesson.commonMistake.goodCode).toBeTruthy();
      expect(lesson.keyTakeaways.length).toBeGreaterThanOrEqual(2);

      // Prediction challenge structure
      expect(lesson.prediction).toBeDefined();
      expect(lesson.prediction.prompt).toBeTruthy();
      expect(lesson.prediction.code).toBeTruthy();
      expect(lesson.prediction.options.length).toBeGreaterThanOrEqual(2);
      expect(lesson.prediction.correctOptionId).toBeTruthy();

      const correctOpt = lesson.prediction.options.find(
        (o) => o.id === lesson.prediction.correctOptionId
      );
      expect(correctOpt).toBeDefined();

      // Quiz structure
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(2);
      for (const q of lesson.quiz) {
        expect(q.question).toBeTruthy();
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        const correctQuizOpt = q.options.find((o) => o.id === q.correctOptionId);
        expect(correctQuizOpt).toBeDefined();
      }
    }
  });

  it('should query paths and lessons accurately via helper functions', () => {
    const lesson1 = getLessonById('foundations-1');
    expect(lesson1).toBeDefined();
    expect(lesson1?.title).toBe('Values & Primitive Types');

    const path = getPathById('foundations');
    expect(path).toBeDefined();
    expect(path?.title).toBe('JavaScript Foundations');

    const foundationsLessons = getLessonsByPath('foundations');
    expect(foundationsLessons).toHaveLength(4);

    const next = getNextLesson('foundations-1');
    expect(next?.id).toBe('foundations-2');

    const prev = getPreviousLesson('foundations-2');
    expect(prev?.id).toBe('foundations-1');

    expect(getPreviousLesson('foundations-1')).toBeNull();
    expect(getNextLesson(ALL_LESSONS[ALL_LESSONS.length - 1].id)).toBeNull();
  });

  it('should execute every lesson starter code without runtime or syntax errors', () => {
    for (const lesson of ALL_LESSONS) {
      const interpreter = createInterpreter();
      const result = interpreter.execute(lesson.starterCode);

      if (!result.success) {
        throw new Error(
          `Lesson [${lesson.id}: ${lesson.title}] starter code failed with error: ${result.error?.message}`
        );
      }

      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();
    }
  });

  it('should execute every lesson prediction snippet cleanly on the interpreter', () => {
    for (const lesson of ALL_LESSONS) {
      const interpreter = createInterpreter();
      const result = interpreter.execute(lesson.prediction.code);

      if (!result.success) {
        throw new Error(
          `Lesson [${lesson.id}: ${lesson.title}] prediction snippet failed with error: ${result.error?.message}`
        );
      }

      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();
    }
  });
});
