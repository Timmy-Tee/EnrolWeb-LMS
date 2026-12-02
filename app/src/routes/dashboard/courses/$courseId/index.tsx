import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, ChevronDown, Clock, FileText, KeyRound, Layers, Lock, PlayCircle, Download } from "lucide-react";
import { useAuth } from "#auth/auth";
import { PageContainer } from "#components/PageContainer";
import { Chip } from "#components/common/Chip";
import { CourseThumb } from "#components/common/CourseThumb";
import { ErrorState, PageSpinner } from "#components/common/StateViews";
import { LessonBar, stepsFor } from "#components/common/LessonBar";
import { useToast } from "#components/common/Toast";
import { Button, buttonVariants } from "#components/ui/button";
import { useCourse, useEnroll } from "#hooks/useLms";
import { friendlyError } from "#lib/api";
import { canAccess, flattenLessons } from "#lib/course";
import { plural, titleCase } from "#lib/format";
import { summarize, useProgress } from "#lib/progress";
import type { Course } from "#lib/types";
import { cn } from "#lib/utils";

export const Route = createFileRoute("/dashboard/courses/$courseId/")({ component: CourseDetail });

function CourseDetail() {
  const { courseId } = Route.useParams();
  const { course, isLoading, isError, error, refetch, notFound } = useCourse(courseId);

  if (isLoading) return <PageSpinner label="Loading course" />;
  if (isError) return <PageContainer><ErrorState error={error} onRetry={() => refetch()} /></PageContainer>;
  if (notFound || !course)
    return (
      <PageContainer>
        <div className="space-y-4 py-16 text-center">
          <h1 className="text-2xl font-semibold">Course not found</h1>
          <p className="text-muted-foreground">It may have been removed, or the link is incorrect.</p>
          <Link to="/dashboard/courses" className={cn(buttonVariants(), "h-11 px-5")}>Back to courses</Link>
        </div>
      </PageContainer>
    );
  return <Detail course={course} />;
}

function useCourseAction(course: Course) {
  const { userId, department } = useAuth();
  const toast = useToast();
  const entry = useProgress(userId)[course._id];
  const lessons = flattenLessons(course);
  const sum = summarize(lessons, entry);
  const enroll = useEnroll(userId);
  const locked = !canAccess(course, department);

  const doEnroll = async () => {
    try {
      const r = await enroll.mutateAsync(course._id);
      toast({
        tone: "success",
        title: r.result === "already" ? "You're already enrolled" : "You're enrolled",
        body: "Open the first lesson whenever you're ready.",
      });
    } catch (e) {
      toast({ tone: "error", title: "Couldn't enrol you", body: friendlyError(e) });
    }
  };

  return { userId, entry, lessons, sum, locked, doEnroll, enrolling: enroll.isPending, enrolled: !!entry };
}

function ActionButton({ course, a }: { course: Course; a: ReturnType<typeof useCourseAction> }) {
  const big = "h-12 w-full text-base";
  if (!a.userId)
    return (
      <Link to="/dashboard/account" className={cn(buttonVariants({ variant: "outline" }), big)}>
        <KeyRound /> Add learner ID to enrol
      </Link>
    );
  if (a.locked)
    return (
      <Button disabled className={big}>
        <Lock /> Only for {course.department}
      </Button>
    );
  if (a.enrolled && a.sum.next)
    return (
      <Link
        to="/dashboard/courses/$courseId/learn"
        params={{ courseId: course._id }}
        search={{ m: a.sum.next.moduleId, s: a.sum.next.subModuleId }}
        className={cn(buttonVariants(), big)}
      >
        {a.sum.completed ? "Review course" : a.sum.doneCount ? "Continue learning" : "Start learning"}
      </Link>
    );
  return (
    <Button className={big} onClick={a.doEnroll} disabled={a.enrolling || !a.lessons.length}>
      {a.enrolling ? "Enrolling…" : a.lessons.length ? "Enrol for free" : "No lessons yet"}
    </Button>
  );
}

function Detail({ course }: { course: Course }) {
  const a = useCourseAction(course);
  const { sum, lessons } = a;
  const about = course.overview || course.description;
  const aims = (course.aim ?? []).filter((x) => x.title);
  const resources = (course.resources ?? []).filter((r) => r.name || r.src);

  // `withAction` is false for the phone copy: there the sticky bottom bar already holds the button
  const renderPanel = (withAction: boolean) => (
    <div className="space-y-4 rounded-2xl border border-line bg-card p-5">
      {a.enrolled ? (
        <div className="space-y-2">
          <LessonBar steps={stepsFor(lessons, sum.done, sum.next?.key)} thick />
          <p className="text-sm text-muted-foreground">
            {sum.completed ? "You've completed this course." : `${sum.doneCount} of ${sum.total} lessons done`}
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-lg font-semibold text-ink">Free for employees</p>
          <p className="text-sm text-muted-foreground">Enrol once, then pick up anywhere.</p>
        </div>
      )}
      {withAction && <ActionButton course={course} a={a} />}
      {a.locked && <p className="text-xs text-muted-foreground">This course is limited to the {course.department} department.</p>}
    </div>
  );

  return (
    <PageContainer className="pb-32 lg:pb-10">
      <Link to="/dashboard/courses" className="mb-4 inline-flex h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-main">
        <ArrowLeft className="size-4" /> All courses
      </Link>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10">
        <div className="min-w-0 space-y-8">
          <div className="overflow-hidden rounded-2xl border border-line">
            <CourseThumb course={course} className="aspect-[16/8] sm:aspect-[16/7]" />
          </div>

          <header className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <Chip tone={course.courseType === "General" ? "sky" : "brand"}>{course.courseType === "General" ? "Everyone" : course.department}</Chip>
              {sum.completed && <Chip tone="ok" icon={<Check className="size-3" />}>Completed</Chip>}
            </div>
            <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{titleCase(course.title)}</h1>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {course.duration && <span className="inline-flex items-center gap-1.5"><Clock className="size-4" />{course.duration}</span>}
              <span className="inline-flex items-center gap-1.5"><Layers className="size-4" />{plural(course.modules?.length ?? 0, "module")}, {plural(lessons.length, "lesson")}</span>
            </div>
          </header>

          {/* On phones the enrol card sits right under the title; on desktop it lives in the right column */}
          <div className="lg:hidden">{renderPanel(false)}</div>

          {about && (
            <section className="space-y-2">
              <h2 className="text-xl font-semibold">About this course</h2>
              <p className="max-w-[68ch] whitespace-pre-line leading-relaxed text-ink/85">{about}</p>
              {course.overview && course.description && !course.overview.includes(course.description) && (
                <p className="max-w-[68ch] leading-relaxed text-muted-foreground">{course.description}</p>
              )}
            </section>
          )}

          {aims.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">What you'll learn</h2>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {aims.map((x, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ok-soft text-ok"><Check className="size-3" /></span>
                    <span>{x.title}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Curriculum</h2>
            {lessons.length === 0 ? (
              <p className="text-sm text-muted-foreground">Lessons haven't been added yet.</p>
            ) : (
              <div className="space-y-3">
                {(course.modules ?? []).map((m, mi) => {
                  const ls = lessons.filter((l) => l.moduleId === m.moduleId);
                  const doneN = ls.filter((l) => sum.done.has(l.key)).length;
                  return (
                    <details key={m.moduleId ?? mi} className="module overflow-hidden rounded-2xl border border-line bg-card" open={mi === 0}>
                      <summary className="flex min-h-14 items-center gap-3 px-4 py-3">
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-ink">{m.moduleTitle || `Module ${mi + 1}`}</span>
                          <span className="block text-xs text-muted-foreground">
                            {a.enrolled ? `${doneN} of ${ls.length} done` : plural(ls.length, "lesson")}
                          </span>
                        </span>
                        <ChevronDown className="chev size-5 shrink-0 text-muted-foreground transition-transform" />
                      </summary>
                      <ul className="border-t border-line">
                        {ls.map((l) => {
                          const done = sum.done.has(l.key);
                          const Icon = l.type === "video" ? PlayCircle : FileText;
                          const inner = (
                            <>
                              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", done ? "bg-ok-soft text-ok" : "bg-muted text-muted-foreground")}>
                                {done ? <Check className="size-4" /> : <Icon className="size-4" />}
                              </span>
                              <span className="min-w-0 flex-1 text-sm">{l.title}</span>
                              <span className="shrink-0 text-xs text-muted-foreground">{l.type === "video" ? "Video" : "Reading"}</span>
                            </>
                          );
                          return (
                            <li key={l.key} className="border-b border-line last:border-0">
                              {a.enrolled && !a.locked ? (
                                <Link
                                  to="/dashboard/courses/$courseId/learn"
                                  params={{ courseId: course._id }}
                                  search={{ m: l.moduleId, s: l.subModuleId }}
                                  className="flex min-h-12 items-center gap-3 px-4 py-2 hover:bg-muted/60"
                                >
                                  {inner}
                                </Link>
                              ) : (
                                <div className="flex min-h-12 items-center gap-3 px-4 py-2">{inner}</div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                  );
                })}
              </div>
            )}
          </section>

          {resources.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">Resources</h2>
              <ul className="space-y-2">
                {resources.map((r, i) => (
                  <li key={i} className="flex items-center gap-3 rounded-xl border border-line bg-card p-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-main-soft text-main"><FileText className="size-5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{r.name || "Resource"}</p>
                      {r.meta && <p className="truncate text-xs text-muted-foreground">{r.meta}</p>}
                    </div>
                    {r.src && (
                      <a href={r.src} target="_blank" rel="noreferrer" aria-label={`Open ${r.name || "resource"}`} className="grid size-10 shrink-0 place-items-center rounded-full text-main hover:bg-main-soft">
                        <Download className="size-5" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">{renderPanel(true)}</div>
        </aside>
      </div>

      {/* Phone: the main action stays reachable while scrolling the curriculum */}
      <div className="safe-bottom fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
        <ActionButton course={course} a={a} />
      </div>
    </PageContainer>
  );
}
