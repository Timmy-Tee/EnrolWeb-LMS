import type { Course, LessonType } from "./types";

export interface Lesson {
  key: string; // "moduleId:subModuleId" – same key used in the progress store
  index: number;
  moduleId: number;
  moduleTitle: string;
  subModuleId: number;
  title: string;
  type: LessonType;
  videoUrl?: string;
  content?: string;
}

export const lessonKey = (moduleId: number, subModuleId: number) => `${moduleId}:${subModuleId}`;

export function flattenLessons(course?: Course): Lesson[] {
  const out: Lesson[] = [];
  for (const m of course?.modules ?? []) {
    for (const s of m.subModules ?? []) {
      out.push({
        key: lessonKey(m.moduleId, s.subModuleId),
        index: out.length,
        moduleId: m.moduleId,
        moduleTitle: m.moduleTitle || `Module ${m.moduleId}`,
        subModuleId: s.subModuleId,
        title: s.title || s.subModuleTitle || `Lesson ${out.length + 1}`,
        type: s.subModuleType === "reading" || (!s.videoUrl && s.courseContent) ? "reading" : "video",
        videoUrl: s.videoUrl,
        content: s.courseContent,
      });
    }
  }
  return out;
}

/** Mirrors the server rule: General courses are open; Department courses need a matching department. */
export function canAccess(course: Course, department: string | null | undefined) {
  if (course.courseType === "General") return true;
  if (!department) return true; // unknown department → let the server decide
  return course.department === department;
}

export function lessonCount(course: Course) {
  return (course.modules ?? []).reduce((n, m) => n + (m.subModules?.length ?? 0), 0);
}
