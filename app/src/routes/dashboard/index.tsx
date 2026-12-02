import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CheckCircle2, KeyRound, PlayCircle } from "lucide-react";
import { useAuth } from "#auth/auth";
import { PageContainer } from "#components/PageContainer";
import { Skeleton } from "#components/ui/skeleton";
import { buttonVariants } from "#components/ui/button";
import { CourseCard } from "#components/common/CourseCard";
import { CourseThumb } from "#components/common/CourseThumb";
import { CardGridSkeleton, ErrorState } from "#components/common/StateViews";
import { LessonBar, stepsFor } from "#components/common/LessonBar";
import { useCatalog, useStats } from "#hooks/useLms";
import { canAccess, flattenLessons } from "#lib/course";
import { greeting, titleCase } from "#lib/format";
import { summarize, useProgress } from "#lib/progress";
import { cn } from "#lib/utils";

export const Route = createFileRoute("/dashboard/")({ component: Dashboard });

function Dashboard() {
  const { user, userId, department } = useAuth();
  const stats = useStats(userId);
  const catalog = useCatalog();
  const progress = useProgress(userId);

  const courses = catalog.data ?? [];
  const mine = courses
    .filter((c) => progress[c._id])
    .sort((a, b) => progress[b._id].enrolledAt - progress[a._id].enrolledAt);
  const resume = mine.find((c) => progress[c._id].status !== "Completed");
  const suggested = courses.filter((c) => !progress[c._id] && canAccess(c, department)).slice(0, 3);
  const first = user?.fullName?.split(" ")[0];

  return (
    <PageContainer className="space-y-8 sm:space-y-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold sm:text-4xl">
          {greeting()}
          {first ? `, ${first}` : ""}
        </h1>
        <p className="text-muted-foreground">Here's where your learning stands today.</p>
      </div>

      {!userId && (
        <Link
          to="/dashboard/account"
          className="flex items-start gap-3 rounded-2xl border border-warn/30 bg-warn-soft p-4 text-sm text-warn"
        >
          <KeyRound className="mt-0.5 size-5 shrink-0" />
          <span>
            <strong className="font-semibold">Add your learner ID to save progress.</strong> The API needs it to enrol you and track lessons.
            Open Account to set it.
          </span>
        </Link>
      )}

      <section className="grid gap-4 lg:grid-cols-[1fr_17rem]">
        {catalog.isLoading ? (
          <Skeleton className="h-52 rounded-2xl" />
        ) : resume ? (
          <ResumeCard course={resume} />
        ) : (
          <div className="flex flex-col items-start justify-center gap-4 rounded-2xl border border-line bg-card p-6 sm:p-8">
            <span className="grid size-11 place-items-center rounded-full bg-main-soft text-main">
              <BookOpen className="size-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">{mine.length ? "You've finished everything you started" : "Start your first course"}</h2>
              <p className="max-w-md text-sm text-muted-foreground">Courses are free for every employee. Pick one and your progress is saved as you go.</p>
            </div>
            <Link to="/dashboard/courses" className={cn(buttonVariants(), "h-11 px-5 text-sm")}>
              Browse courses
            </Link>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <Stat icon={<PlayCircle className="size-5" />} label="In progress" value={stats.data?.inProgress} loading={stats.isLoading && !!userId} tone="bg-sky-soft text-[#0B6F99]" />
          <Stat icon={<CheckCircle2 className="size-5" />} label="Completed" value={stats.data?.completed} loading={stats.isLoading && !!userId} tone="bg-ok-soft text-ok" />
        </div>
      </section>

      {catalog.isError && <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />}

      {mine.length > 1 && (
        <section className="space-y-4">
          <SectionTitle title="Your courses" to="/dashboard/my-learning" cta="See all" />
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-3">
            {mine.slice(0, 3).map((c) => (
              <div key={c._id} className="w-[80%] shrink-0 snap-start sm:w-auto">
                <CourseCard course={c} entry={progress[c._id]} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <SectionTitle title="Picked for you" sub={department ? `Open to everyone, plus ${department}.` : undefined} to="/dashboard/courses" cta="All courses" />
        {catalog.isLoading ? (
          <CardGridSkeleton count={3} />
        ) : suggested.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {suggested.map((c) => (
              <CourseCard key={c._id} course={c} />
            ))}
          </div>
        ) : (
          !catalog.isError && <p className="text-sm text-muted-foreground">Nothing new to suggest right now.</p>
        )}
      </section>
    </PageContainer>
  );
}

function SectionTitle({ title, sub, to, cta }: { title: string; sub?: string; to: "/dashboard/courses" | "/dashboard/my-learning"; cta: string }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{title}</h2>
        {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
      </div>
      <Link to={to} className="inline-flex h-10 shrink-0 items-center gap-1 text-sm font-medium text-main hover:underline">
        {cta} <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

function Stat({ icon, label, value, loading, tone }: { icon: React.ReactNode; label: string; value?: number; loading: boolean; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tone)}>{icon}</span>
      <div>
        {loading ? <Skeleton className="h-7 w-8" /> : <p className="text-2xl font-semibold leading-none text-ink">{value ?? "–"}</p>}
        <p className="mt-1 text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function ResumeCard({ course }: { course: import("#lib/types").Course }) {
  const { userId } = useAuth(); 
  const entry = useProgress(userId)[course._id];
  const lessons = flattenLessons(course);
  const s = summarize(lessons, entry);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card md:grid md:grid-cols-[15rem_1fr]">
      <CourseThumb course={course} className="h-full max-h-44 md:max-h-none" />
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="space-y-1">
          <p className="text-sm font-medium text-main">Continue where you left off</p>
          <h2 className="line-clamp-2 text-xl font-semibold sm:text-2xl">{titleCase(course.title)}</h2>
          {s.next && <p className="line-clamp-1 text-sm text-muted-foreground">Next: {s.next.title}</p>}
        </div>
        <div className="space-y-1.5">
          <LessonBar steps={stepsFor(lessons, s.done, s.next?.key)} thick />
          <p className="text-xs text-muted-foreground">
            {s.doneCount} of {s.total} lessons done
          </p>
        </div>
        {s.next && (
          <Link
            to="/dashboard/courses/$courseId/learn"
            params={{ courseId: course._id }}
            search={{ m: s.next.moduleId, s: s.next.subModuleId }}
            className={cn(buttonVariants(), "mt-auto h-12 w-full px-6 text-base sm:w-auto sm:self-start")}
          >
            Continue learning
          </Link>
        )}
      </div>
    </div>
  );
}
