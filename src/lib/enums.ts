import { UserRole, Segment, CourseLevel } from "@prisma/client";

function pick<T extends string>(values: Record<string, T>, input: unknown): T | null {
  return typeof input === "string" && (Object.values(values) as string[]).includes(input) ? (input as T) : null;
}

export const parseUserRole = (v: unknown) => pick(UserRole, v);
export const parseSegment = (v: unknown) => pick(Segment, v);
export const parseCourseLevel = (v: unknown) => pick(CourseLevel, v);
