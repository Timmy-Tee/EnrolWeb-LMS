import axios, { AxiosError } from "axios";
import { env } from "#config/env";
import type {
  CoursesPage,
  CreateCoursePayload,
  DashboardStats,
  RegisteredCourseDoc,
  User
} from "./types";

export const http = axios.create({ baseURL: env.API, timeout: 20_000 });

export type ApiErrorCode =
  | "NETWORK"
  | "WRONG_DEPARTMENT"
  | "DUPLICATE_COURSE"
  | "PROGRESS_BLOCKED"
  | "NOT_ENROLLED"
  | "UNKNOWN";

export class ApiError extends Error {
  status?: number;
  code: ApiErrorCode = "UNKNOWN";
}

/** The API answers errors as { error } or { message } depending on the controller. */
export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  const err = new ApiError();
  if (axios.isAxiosError(e)) {
    const ax = e as AxiosError<{ error?: string; message?: string }>;
    if (!ax.response) {
      err.code = "NETWORK";
      err.message = "Can't reach the LMS server. Check your connection and that the API is running.";
      return err;
    }
    err.status = ax.response.status;
    err.message = ax.response.data?.error || ax.response.data?.message || ax.message;
  } else {
    err.message = e instanceof Error ? e.message : "Something went wrong";
  }
  return err;
}

/** Plain-language message for the UI. */
export function friendlyError(e: unknown): string {
  const err = toApiError(e);
  switch (err.code) {
    case "WRONG_DEPARTMENT":
      return "This course is for another department, so you can't enrol in it.";
    case "DUPLICATE_COURSE":
      return "A course with this title and type already exists.";
    case "PROGRESS_BLOCKED":
      return "The server is blocking progress updates for this account because it already has a completed course.";
    case "NOT_ENROLLED":
      return "The server has no enrolment for this course. Enrol first, then continue.";
    default:
      return err.message || "Something went wrong";
  }
}

// ───────────────────────── Endpoints ─────────────────────────

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  try {
    const { data } = await http.get("/courses/dashboard-stats", { params: { userId } });
    return { inProgress: data.inProgress ?? 0, completed: data.completed ?? 0 };
  } catch (e) {
    throw toApiError(e);
  }
}

export interface CourseQuery {
  page: number;
  limit: number;
  search?: string;
  department?: string;
}

/**
 * `page` and `limit` are mandatory on the server (skip(NaN) throws), so they're always sent.
 * The server ignores `search` when `department` is present, so callers should send one or the other.
 */

export async function getCourses(q: CourseQuery): Promise<CoursesPage> {
  try {
    const params: Record<string, string | number> = { page: q.page, limit: q.limit };
    if (q.department) params.department = q.department;
    else if (q.search) params.search = q.search; 
    const { data } = await http.get<CoursesPage>("/courses/all-courses", { params });
    return {
      ...data,
      courses: data.courses ?? [],
      totalPages: data.totalPages ?? 1,
      totalCourse: data.totalCourse ?? 0,
    };
  } catch (e) {
    throw toApiError(e);
  }
}


export async function getUserId(payload: User): Promise<{ userId: string }> {
  try {
    const { data } = await http.get("/user/userId", { params: payload });
    return { userId: data.userId };
  } catch (e) {
    throw toApiError(e);
  }
}

export async function createCourse(payload: CreateCoursePayload): Promise<{ course: string }> {
  try {
    const { data } = await http.post("/courses/create-course", payload);
    return { course: data.course };
  } catch (e) {
    const err = toApiError(e);
    if (/already exist|E11000|duplicate/i.test(err.message)) err.code = "DUPLICATE_COURSE";
    throw err;
  }
}

export type EnrollResult = { result: "enrolled" | "already"; doc?: RegisteredCourseDoc };

export async function enrollCourse(userId: string, courseId: string): Promise<EnrollResult> {
  try {
    const { data } = await http.post("/courses/enroll-course", { userId, courseId });
    return { result: "enrolled", doc: data?.data };
  } catch (e) {
    const err = toApiError(e);
    // 400 "ALready Enrolled" is a success from the learner's point of view.
    if (err.status === 400 && /already enrolled/i.test(err.message)) return { result: "already" };
    if (/wrong department/i.test(err.message)) err.code = "WRONG_DEPARTMENT";
    throw err;
  }
}

export type MarkResult = { completed: true } | { completed: false; doc: RegisteredCourseDoc };

export async function markLesson(input: {
  userId: string;
  courseId: string;
  moduleId: number;
  subModuleId: number;
}): Promise<MarkResult> {
  try {
    const res = await http.patch("/courses/mark-module", input);
    // 200 = every lesson done, course closed. 201 = progress saved.
    if (res.status === 200) return { completed: true };
    const doc = res.data?.userProgress as RegisteredCourseDoc | null;
    if (!doc) {
      const err = new ApiError();
      err.code = "NOT_ENROLLED";
      err.message = "No enrolment found for this course";
      throw err;
    }
    return { completed: false, doc };
  } catch (e) {
    const err = toApiError(e);
    if (err.status === 400 && /completed this course/i.test(err.message)) err.code = "PROGRESS_BLOCKED";
    throw err;
  }
}
