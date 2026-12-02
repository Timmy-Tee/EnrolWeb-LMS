import { useSyncExternalStore } from "react";
import type { CourseStatus, RegisteredCourseDoc } from "./types";
import { lessonKey, type Lesson } from "./course";

/**
 * The API has no "my enrolments / my progress" endpoint. It only reveals progress inside the
 * responses of enroll-course and mark-module. This store keeps that knowledge per learner in
 * localStorage so the app survives reloads. Every server response overwrites it, so it
 * self-heals. When a read endpoint exists, replace the hydrate step and delete the rest.
 */
export interface ProgressEntry {
  status: CourseStatus;
  done: string[];
  enrolledAt: number;
  last?: string;
}
export type ProgressMap = Record<string, ProgressEntry>;

const EMPTY: ProgressMap = {};
const keyFor = (userId: string) => `lms:progress:${userId}`;
const cache = new Map<string, ProgressMap>();
const listeners = new Set<() => void>();

function load(userId: string): ProgressMap {
  const hit = cache.get(userId);
  // console.log("Cached", cache)
  if (hit) return hit;
  let data: ProgressMap = {};
  try {
    data = JSON.parse(localStorage.getItem(keyFor(userId)) || "{}") || {};
  } catch {
    data = {};
  }
  cache.set(userId, data);
  return data;
}

function commit(userId: string, next: ProgressMap) {
  cache.set(userId, next);
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(next));
  } catch {
    /* storage full / blocked: in-memory still works */
  }
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key?.startsWith("lms:progress:")) {
      cache.delete(e.key.replace("lms:progress:", ""));
      listeners.forEach((l) => l());
    }
  });
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function useProgress(userId: string | null): ProgressMap {
  return useSyncExternalStore(
    subscribe,
    () => (userId ? load(userId) : EMPTY),
    () => EMPTY,
  );
}

function patch(userId: string, courseId: string, fn: (e: ProgressEntry) => ProgressEntry) {
  const map = load(userId);
  const current = map[courseId] ?? { status: "In Progress" as CourseStatus, done: [], enrolledAt: Date.now() };
  commit(userId, { ...map, [courseId]: fn(current) });
}

export const progressActions = {
  markEnrolled(userId: string, courseId: string) {
    if (load(userId)[courseId]) return;
    patch(userId, courseId, (e) => e);
  },
  /** Replace local knowledge with what the server just told us. */
  applyServerDoc(userId: string, courseId: string, doc: RegisteredCourseDoc) {
    const found = doc.enrolledCourse?.find((c) => String(c.courseId) === courseId);
    if (!found) return;
    const done = (found.module ?? []).flatMap((m) =>
      (m.subModule ?? []).filter((s) => s.isCompleted).map((s) => lessonKey(m.moduleId, s.subModuleId)),
    );
    patch(userId, courseId, (e) => ({ ...e, done, status: found.courseStatus ?? e.status }));
  },
  completeCourse(userId: string, courseId: string, lessons: Lesson[]) {
    patch(userId, courseId, (e) => ({ ...e, status: "Completed", done: lessons.map((l) => l.key) }));
  },
  setLast(userId: string, courseId: string, key: string) {
    const entry = load(userId)[courseId];
    if (!entry || entry.last === key) return;
    patch(userId, courseId, (e) => ({ ...e, last: key }));
  },
  remove(userId: string, courseId: string) {
    const { [courseId]: _gone, ...rest } = load(userId);
    commit(userId, rest);
  },
};

/** Derived numbers for a course. Counts only lessons that still exist in the course. */
export function summarize(lessons: Lesson[], entry?: ProgressEntry) {
  const done = new Set(entry?.done ?? []);
  const doneCount = lessons.filter((l) => done.has(l.key)).length;
  const completed = entry?.status === "Completed";
  const next = lessons.find((l) => !done.has(l.key)) ?? lessons[0];
  return {
    done,
    doneCount,
    total: lessons.length,
    pct: lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0,
    completed,
    next,
  };
}
