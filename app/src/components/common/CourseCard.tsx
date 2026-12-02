import { Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, Layers, Lock } from "lucide-react";
import type { Course } from "#lib/types";
import { flattenLessons } from "#lib/course";
import { summarize, type ProgressEntry } from "#lib/progress";
import { plural, titleCase } from "#lib/format";
import { Chip } from "./Chip";
import { CourseThumb } from "./CourseThumb";
import { LessonBar, stepsFor } from "./LessonBar";

export function CourseCard({ course, entry, locked }: { course: Course; entry?: ProgressEntry; locked?: boolean }) {
  const lessons = flattenLessons(course);
  const s = summarize(lessons, entry);
  const enrolled = !!entry;

  return (
    <Link
      to="/dashboard/courses/$courseId"
      params={{ courseId: course._id }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card transition-colors hover:border-main/40 focus-visible:border-main"
    >
      <div className="relative overflow-hidden">
        <CourseThumb course={course} className={locked ? "opacity-60 grayscale-[40%]" : undefined} />
        {locked && (
          <span className="absolute left-3 top-3">
            <Chip tone="warn" icon={<Lock className="size-3" />}>
              Other department
            </Chip>
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          <Chip tone={course.courseType === "General" ? "sky" : "brand"}>
            {course.courseType === "General" ? "Everyone" : course.department || "Department"}
          </Chip>
          {s.completed && (
            <Chip tone="ok" icon={<CheckCircle2 className="size-3" />}>
              Completed
            </Chip>
          )}
        </div>

        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-ink sm:text-[1.05rem]">
          {titleCase(course.title)}
        </h3>
        {course.description && <p className="line-clamp-2 text-sm text-muted-foreground">{course.description}</p>}

        <div className="mt-auto space-y-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {course.duration && (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" />
                {course.duration}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Layers className="size-3.5" />
              {plural(lessons.length, "lesson")}
            </span>
          </div>

          {enrolled && lessons.length > 0 ? (
            <div className="space-y-1.5">
              <LessonBar steps={stepsFor(lessons, s.done, s.next?.key)} />
              <p className="text-xs text-muted-foreground">
                {s.completed ? "All lessons done" : `${s.doneCount} of ${s.total} lessons done`}
              </p>
            </div>
          ) : (
            <p className="text-xs font-medium text-main">{locked ? "Not available for you" : "Free to enrol"}</p>
          )}
        </div>
      </div>
    </Link>
  );
}
