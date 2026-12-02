import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, ChevronDown, FileText, ListVideo, PartyPopper, PlayCircle } from "lucide-react";
import { useAuth } from "#auth/auth";
import { Button, buttonVariants } from "#components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "#components/ui/sheet";
import { LessonBar, stepsFor } from "#components/common/LessonBar";
import { ReadingContent, VideoEmbed } from "#components/common/LessonContent";
import { ErrorState, PageSpinner } from "#components/common/StateViews";
import { useToast } from "#components/common/Toast";
import { useCourse, useEnroll, useMarkLesson } from "#hooks/useLms";
import { friendlyError } from "#lib/api";
import { flattenLessons, type Lesson } from "#lib/course";
import { titleCase } from "#lib/format";
import { summarize, useProgress } from "#lib/progress";
import { cn } from "#lib/utils";

interface LearnSearch {
  m?: number;
  s?: number;
}
const num = (v: unknown) => (Number.isFinite(Number(v)) && v !== "" && v != null ? Number(v) : undefined);

export const Route = createFileRoute("/dashboard/courses/$courseId/learn")({
  validateSearch: (s: Record<string, unknown>): LearnSearch => ({ m: num(s.m), s: num(s.s) }),
  component: Learn,
});

function Learn() {
  const { courseId } = Route.useParams();
  const { m, s } = Route.useSearch();
  const navigate = useNavigate();
  const toast = useToast();
  const { userId } = useAuth();
  const { course, isLoading, isError, error, refetch, notFound } = useCourse(courseId);
  const entry = useProgress(userId)[courseId];
  const lessons = useMemo(() => flattenLessons(course), [course]);
  const sum = summarize(lessons, entry);
  const mark = useMarkLesson(userId, course);
  const enroll = useEnroll(userId);
  const [drawer, setDrawer] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const current = lessons.find((l) => l.moduleId === m && l.subModuleId === s) ?? sum.next ?? lessons[0];

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [current?.key]);

  if (isLoading) return <PageSpinner label="Opening course" />;
  if (isError) return <div className="mx-auto max-w-xl p-6"><ErrorState error={error} onRetry={() => refetch()} /></div>;
  if (notFound || !course || !current)
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="space-y-3">
          <p className="font-semibold">This course has no lessons to show.</p>
          <Link to="/dashboard/courses" className={cn(buttonVariants(), "h-11 px-5")}>Back to courses</Link>
        </div>
      </div>
    );

  const go = (l: Lesson) =>
    navigate({ to: "/dashboard/courses/$courseId/learn", params: { courseId }, search: { m: l.moduleId, s: l.subModuleId } });

  // Not enrolled on this device yet: enrol (or sync an existing enrolment) before showing lessons.
  if (!entry) {
    const run = async () => {
      try {
        await enroll.mutateAsync(courseId);
      } catch (e) {
        toast({ tone: "error", title: "Couldn't enrol you", body: friendlyError(e) });
      }
    };
    return (
      <div className="grid min-h-dvh place-items-center px-6">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-card p-6 text-center">
          <h1 className="text-xl font-semibold">{titleCase(course.title)}</h1>
          <p className="text-sm text-muted-foreground">
            {userId ? "Enrol to start learning and have your progress saved." : "Add your learner ID in Account first so progress can be saved."}
          </p>
          {userId ? (
            <Button className="h-12 w-full text-base" onClick={run} disabled={enroll.isPending}>{enroll.isPending ? "Enrolling…" : "Enrol for free"}</Button>
          ) : (
            <Link to="/dashboard/account" className={cn(buttonVariants(), "h-12 w-full text-base")}>Open Account</Link>
          )}
          <Link to="/dashboard/courses/$courseId" params={{ courseId }} className="inline-block text-sm text-muted-foreground hover:text-main">Back to course details</Link>
        </div>
      </div>
    );
  }

  const prev = lessons[current.index - 1];
  const next = lessons[current.index + 1];
  const isDone = sum.done.has(current.key) || sum.completed;
  const isLast = !next;

  const markAndContinue = async () => {
    if (isDone) return next ? go(next) : undefined;
    if (!current.moduleId || !current.subModuleId) {
      toast({ tone: "error", title: "This lesson can't be saved", body: "It has no ID set up in the course data." });
      return;
    }
    try {
      const res = await mark.mutateAsync({ moduleId: current.moduleId, subModuleId: current.subModuleId });
      if (res.completed) toast({ tone: "success", title: "Course completed", body: "Nice work. It now shows in your completed list." });
      else if (next) go(next);
      else toast({ tone: "info", title: "Lesson saved", body: "A few earlier lessons are still open. Check the lesson list." });
    } catch (e) {
      toast({ tone: "error", title: "Couldn't save your progress", body: friendlyError(e) });
    }
  };

  const curriculum = (
    <Curriculum
      course={course}
      lessons={lessons}
      done={sum.done}
      currentKey={current.key}
      onSelect={(l) => {
        setDrawer(false);
        go(l);
      }}
    />
  );

  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="shrink-0 border-b border-line bg-card">
        <div className="flex h-14 items-center gap-1 px-2 sm:px-4">
          <Link to="/dashboard/courses/$courseId" params={{ courseId }} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted" aria-label="Back to course">
            <ArrowLeft className="size-5" />
          </Link>
          <div className="min-w-0 flex-1 px-1">
            <p className="truncate text-sm font-semibold text-ink">{titleCase(course.title)}</p>
            <p className="text-xs text-muted-foreground">{sum.doneCount} of {sum.total} lessons done</p>
          </div>
          <Button variant="outline" className="h-10 gap-2 px-3 lg:hidden" onClick={() => setDrawer(true)}>
            <ListVideo /> Lessons
          </Button>
        </div>
        <LessonBar steps={stepsFor(lessons, sum.done, current.key)} className="px-3 pb-2.5 sm:px-4" />
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <main ref={mainRef} className="flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-8">
            <div className="mx-auto max-w-3xl space-y-5">
              {sum.completed && (
                <div className="flex items-center gap-3 rounded-2xl bg-ok-soft p-4 text-sm text-ok">
                  <PartyPopper className="size-5 shrink-0" />
                  <p className="flex-1"><strong className="font-semibold">Course completed.</strong> You can revisit any lesson.</p>
                  <Link to="/dashboard/my-learning" className="shrink-0 font-semibold underline">My learning</Link>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-sm text-muted-foreground">
                  {current.moduleTitle}, lesson {current.index + 1} of {lessons.length}
                </p>
                <h1 className="text-2xl font-semibold leading-snug sm:text-3xl">{current.title}</h1>
              </div>

              {current.type === "video" ? (
                <VideoEmbed url={current.videoUrl} title={current.title} />
              ) : (
                <ReadingContent content={current.content} />
              )}
              {current.type === "video" && current.content && <ReadingContent content={current.content} />}
            </div>
          </main>

          <footer className="safe-bottom shrink-0 border-t border-line bg-card px-3 py-3 sm:px-6">
            <div className="mx-auto flex max-w-3xl items-center gap-2 sm:gap-3">
              <Button variant="outline" className="h-12 w-12 shrink-0 px-0 sm:w-auto sm:px-4" disabled={!prev} onClick={() => prev && go(prev)} aria-label="Previous lesson">
                <ArrowLeft /> <span className="hidden sm:inline">Previous</span>
              </Button>
              <Button className="h-12 flex-1 text-base" onClick={markAndContinue} disabled={mark.isPending}>
                {mark.isPending ? "Saving…" : isDone ? (next ? <>Next lesson <ArrowRight /></> : <><Check /> You've finished</>) : isLast ? <><Check /> Mark complete and finish</> : <><Check /> Mark complete and continue</>}
              </Button>
              <Button variant="outline" className="h-12 w-12 shrink-0 px-0 sm:w-auto sm:px-4" disabled={!next} onClick={() => next && go(next)} aria-label="Skip to next lesson">
                <span className="hidden sm:inline">Skip</span> <ArrowRight />
              </Button>
            </div>
          </footer>
        </div>

        <aside className="scroll-thin hidden w-[22rem] shrink-0 overflow-y-auto border-l border-line bg-card lg:block" aria-label="Lessons">
          <div className="border-b border-line px-5 py-4">
            <p className="font-semibold text-ink">Lessons</p>
          </div>
          {curriculum}
        </aside>
      </div>

      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" className="w-[88%] max-w-sm gap-0 p-0">
          <SheetHeader className="border-b border-line p-4 pr-12">
            <SheetTitle>Lessons</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">{curriculum}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Curriculum({
  course,
  lessons,
  done,
  currentKey,
  onSelect,
}: {
  course: NonNullable<ReturnType<typeof useCourse>["course"]>;
  lessons: Lesson[];
  done: Set<string>;
  currentKey: string;
  onSelect: (l: Lesson) => void;
}) {
  return (
    <div>
      {(course.modules ?? []).map((m, mi) => {
        const ls = lessons.filter((l) => l.moduleId === m.moduleId);
        const has = ls.some((l) => l.key === currentKey);
        const doneN = ls.filter((l) => done.has(l.key)).length;
        return (
          <details key={m.moduleId ?? mi} className="module border-b border-line" open={has || mi === 0}>
            <summary className="flex min-h-14 items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">{m.moduleTitle || `Module ${mi + 1}`}</span>
                <span className="block text-xs text-muted-foreground">{doneN} of {ls.length} done</span>
              </span>
              <ChevronDown className="chev size-4 shrink-0 text-muted-foreground transition-transform" />
            </summary>
            <ul className="pb-2">
              {ls.map((l) => {
                const d = done.has(l.key);
                const active = l.key === currentKey;
                const Icon = l.type === "video" ? PlayCircle : FileText;
                return (
                  <li key={l.key}>
                    <button
                      onClick={() => onSelect(l)}
                      aria-current={active ? "true" : undefined}
                      className={cn("flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors", active ? "bg-main-soft font-medium text-main" : "hover:bg-muted/60")}
                    >
                      <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", d ? "bg-ok text-white" : active ? "bg-main text-white" : "bg-muted text-muted-foreground")}>
                        {d ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
                      </span>
                      <span className="min-w-0 flex-1">{l.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </div>
  );
}
