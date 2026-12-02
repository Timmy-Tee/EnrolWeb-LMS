import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createCourse,
  enrollCourse,
  getCourses,
  getDashboardStats,
  markLesson,
  toApiError,
  type CourseQuery,
} from "#lib/api";
import { progressActions } from "#lib/progress";
import { flattenLessons } from "#lib/course";
import type { Course, CreateCoursePayload } from "#lib/types";

export const PAGE_SIZE = 9;


export function useStats(userId: string | null) {
  return useQuery({
    queryKey: ["stats", userId],
    queryFn: () => getDashboardStats(userId!),
    enabled: !!userId,
    staleTime: 30_000,
  });
}

/** Server-side paged catalogue (search / department / page). */
export function useCoursePage(
  q: Omit<CourseQuery, "limit"> & { limit?: number },
) {
  const query = { ...q, limit: q.limit ?? PAGE_SIZE };
  return useQuery({
    queryKey: ["courses", query],
    queryFn: () => getCourses(query),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

/**
 * Every course, fetched page by page. The API has no "get one course" endpoint, so detail,
 * dashboard and "my learning" resolve courses from here.
 */
export function useCatalog() {
  return useQuery({
    queryKey: ["catalog"],
    queryFn: async () => {
      const all: Course[] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const res = await getCourses({ page, limit: 50 });
        all.push(...res.courses);
        totalPages = res.totalPages;
        page += 1;
      } while (page <= totalPages && page <= 20);
      return all;
    },
    staleTime: 5 * 60_000,
  });
}

export function useCourse(courseId?: string) {
  const catalog = useCatalog();
  const course = catalog.data?.find((c) => c._id === courseId);
  return { ...catalog, course, notFound: catalog.isSuccess && !course };
}

export function useEnroll(userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (courseId: string) => {
      if (!userId)
        throw toApiError(new Error("Set your learner ID in Account first."));
      const res = await enrollCourse(userId, courseId);
      return { courseId, ...res };
    },
    onSuccess: ({ courseId, doc }) => {
      progressActions.markEnrolled(userId!, courseId);
      if (doc) progressActions.applyServerDoc(userId!, courseId, doc);
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

export function useMarkLesson(userId: string | null, course?: Course) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { moduleId: number; subModuleId: number }) => {
      if (!userId || !course)
        throw toApiError(new Error("Missing learner or course"));
      return markLesson({ userId, courseId: course._id, ...vars });
    },
    onSuccess: (res) => {
      if (res.completed)
        progressActions.completeCourse(
          userId!,
          course!._id,
          flattenLessons(course),
        );
      else progressActions.applyServerDoc(userId!, course!._id, res.doc);
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: (err) => {
      if (toApiError(err).code === "NOT_ENROLLED" && userId && course)
        progressActions.remove(userId, course._id);
    },
  });
}

export function useCreateCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCoursePayload) => createCourse(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["courses"] });
      qc.invalidateQueries({ queryKey: ["catalog"] });
    },
  });
}
