export type OrderedStep =
  | { kind: "LESSON"; id: string; moduleId: string; title: string }
  | { kind: "MODULE_QUIZ"; id: string; moduleId: string; title: string };

export type ProgressionModuleInput = {
  id: string;
  order: number;
  title: string;
  lessons: Array<{ id: string; order: number; title: string }>;
  moduleQuiz: { id: string; title: string } | null;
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
 * Computes strict sequential unlock state across all lessons and module mini-quizzes.
 * Step k+1 is only unlocked if Step k is completed (or passed for a module quiz).
 */
export function computeCourseProgression(
  modules: ProgressionModuleInput[],
  completedLessonIds: Set<string>,
  passedModuleQuizIds: Set<string>,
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
    if (mod.moduleQuiz) {
      steps.push({
        kind: "MODULE_QUIZ",
        id: mod.moduleQuiz.id,
        moduleId: mod.id,
        title: mod.moduleQuiz.title,
      });
    }
  }

  const unlockedLessonIds: string[] = [];
  const unlockedModuleQuizIds: string[] = [];
  let prevCompleted = true;
  let completedStepCount = 0;

  for (const step of steps) {
    const isDone =
      step.kind === "LESSON"
        ? completedLessonIds.has(step.id)
        : passedModuleQuizIds.has(step.id);

    if (isDone) completedStepCount += 1;

    const isUnlocked = bypassLock || prevCompleted || isDone;
    if (isUnlocked) {
      if (step.kind === "LESSON") unlockedLessonIds.push(step.id);
      else unlockedModuleQuizIds.push(step.id);
    }

    prevCompleted = isDone;
  }

  const totalStepCount = steps.length;
  const overallProgressPct =
    totalStepCount > 0 ? Math.round((completedStepCount / totalStepCount) * 100) : 0;
  const finalQuizUnlocked = bypassLock || (totalStepCount > 0 && completedStepCount === totalStepCount);

  return {
    steps,
    unlockedLessonIds,
    unlockedModuleQuizIds,
    finalQuizUnlocked,
    overallProgressPct,
    completedStepCount,
    totalStepCount,
  };
}
