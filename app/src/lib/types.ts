// Shapes mirror the API models (api/models/*.js) and controller responses exactly.

export const DEPARTMENTS = [
  "Customer Success & Support",
  "Technology / Digital Platforms",
  "Growth - Sales",
  "Growth - Commercial Operations",
  "Management",
] as const;

export type CourseType = "General" | "Department";
export type CourseStatus = "Not Started" | "In Progress" | "Completed";
export type LessonType = "video" | "reading";

export interface SubModule {
  subModuleId: number;
  subModuleTitle?: string;
  subModuleType?: LessonType;
  title?: string;
  videoUrl?: string;
  courseContent?: string;
}

export interface CourseModule {
  moduleId: number;
  moduleTitle?: string;
  subModules?: SubModule[];
}

export interface CourseResource {
  name?: string;
  meta?: string;
  src?: string;
  alt?: string;
}

export interface Course {
  _id: string;
  courseId?: number;
  title: string;
  courseType: CourseType;
  department?: string;
  description?: string;
  thumbnail?: string | null;
  overview?: string;
  aim?: { title?: string }[];
  studentsEnrolled?: number;
  duration?: string;
  modules?: CourseModule[];
  resources?: CourseResource[];
}

export interface CoursesPage {
  message: string;
  courses: Course[];
  currentPage: number;
  totalPages: number;
  totalCourse: number;
}

export interface DashboardStats {
  inProgress: number;
  completed: number;
}

/** What the API returns inside `userProgress` (a registered-course document). */
export interface RegisteredCourseDoc {
  enrolledCourse?: {
    courseId: string;
    isEnrolled?: boolean;
    courseStatus?: CourseStatus;
    module?: { moduleId: number; subModule?: { subModuleId: number; isCompleted?: boolean }[] }[];
  }[];
}

/** Payload accepted by POST /create-course (note: the API reads `module`, not `modules`). */
export interface CreateCoursePayload {
  title: string;
  courseType: CourseType;
  department?: string;
  description?: string;
  overview?: string;
  aim?: { title: string }[];
  duration?: string;
  module?: {
    moduleId: number;
    moduleTitle: string;
    subModules: SubModule[];
  }[];
  resources?: CourseResource[];
}


export interface User {
  fullName: string;
  email: string;
  department: string;
  profilePicture: string;
}