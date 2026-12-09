export type OrderedStep = {
  kind: "LESSON";
  id: string;
  moduleId: string;
  title: string;
};

export type ProgressionModuleInput = {
  id: string;
  order: number;
  title: string;
  lessons: Array<{ id: string; order: number; title: string }>;
  moduleQuiz?: { id: string; title: string } | null;
};

export type CourseProgression = {
  steps: OrderedStep[];
  unlockedLessonIds: string[];
  unlockedModuleQuizIds: string[];
  finalQuizUnlocked: boolean;
  overallProgressPct: number;
  completedStepCount: number;
  totalStepCount: number;
};

/**
 * Video & PPT-first sequential progression:
 * Lesson k+1 is unlocked once Lesson k is completed.
 * Module quizzes are optional and do NOT block moving to the next module.
 */
export function computeCourseProgression(
  modules: ProgressionModuleInput[],
  completedLessonIds: Set<string>,
  _passedModuleQuizIds?: Set<string>,
  bypassLock = false
): CourseProgression {
  const sortedModules = [...modules].sort((a, b) => a.order - b.order);
  const steps: OrderedStep[] = [];

  for (const mod of sortedModules) {
    const sortedLessons = [...mod.lessons].sort((a, b) => a.order - b.order);
    for (const les of sortedLessons) {
      steps.push({
        kind: "LESSON",
        id: les.id,
        moduleId: mod.id,
        title: les.title,
      });
    }
  }

  const unlockedLessonIds: string[] = [];
  let prevCompleted = true;
  let completedStepCount = 0;

  for (const step of steps) {
    const isDone = completedLessonIds.has(step.id);
    if (isDone) completedStepCount += 1;

    const isUnlocked = bypassLock || prevCompleted || isDone;
    if (isUnlocked) {
      unlockedLessonIds.push(step.id);
    }

    prevCompleted = isDone;
  }

  const totalStepCount = steps.length;
  const overallProgressPct =
    totalStepCount > 0 ? Math.round((completedStepCount / totalStepCount) * 100) : 0;
  const finalQuizUnlocked =
    bypassLock || (totalStepCount > 0 && completedStepCount === totalStepCount);

  return {
    steps,
    unlockedLessonIds,
    unlockedModuleQuizIds: sortedModules
      .map((m) => m.moduleQuiz?.id)
      .filter(Boolean) as string[],
    finalQuizUnlocked,
    overallProgressPct,
    completedStepCount,
    totalStepCount,
  };
}
