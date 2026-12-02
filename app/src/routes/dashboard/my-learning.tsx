import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { useAuth } from "#auth/auth";
import { PageContainer, PageHeader } from "#components/PageContainer";
import { CourseCard } from "#components/common/CourseCard";
import { CardGridSkeleton, EmptyState, ErrorState } from "#components/common/StateViews";
import { buttonVariants } from "#components/ui/button";
import { useCatalog } from "#hooks/useLms";
import { useProgress } from "#lib/progress";
import { cn } from "#lib/utils";

export const Route = createFileRoute("/dashboard/my-learning")({ component: MyLearning });

type Filter = "all" | "progress" | "done";

function MyLearning() {
  const { userId } = useAuth();
  const catalog = useCatalog();
  const progress = useProgress(userId);
  const [filter, setFilter] = useState<Filter>("all");

  const mine = (catalog.data ?? [])
    .filter((c) => progress[c._id])
    .sort((a, b) => progress[b._id].enrolledAt - progress[a._id].enrolledAt);
  const done = mine.filter((c) => progress[c._id].status === "Completed");
  const active = mine.filter((c) => progress[c._id].status !== "Completed");
  const shown = filter === "all" ? mine : filter === "done" ? done : active;

  const tabs: { id: Filter; label: string; n: number }[] = [
    { id: "all", label: "All", n: mine.length },
    { id: "progress", label: "In progress", n: active.length },
    { id: "done", label: "Completed", n: done.length },
  ];

  return (
    <PageContainer>
      <PageHeader title="My learning" sub="Everything you've enrolled in, with your progress." />

      <div role="tablist" aria-label="Filter your courses" className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={filter === t.id}
            onClick={() => setFilter(t.id)}
            className={cn(
              "h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
              filter === t.id ? "border-main bg-main text-white" : "border-line bg-card text-muted-foreground hover:text-ink",
            )}
          >
            {t.label} <span className="opacity-70">{t.n}</span>
          </button>
        ))}
      </div>

      {catalog.isLoading ? (
        <CardGridSkeleton count={3} />
      ) : catalog.isError ? (
        <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="size-5" />}
          title={mine.length ? "Nothing in this list yet" : "You haven't enrolled in anything yet"}
          body="Find a course you like and press Enrol. It will appear here."
          action={
            <Link to="/dashboard/courses" className={cn(buttonVariants(), "h-11 px-5 text-sm")}>
              Browse courses
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => (
            <CourseCard key={c._id} course={c} entry={progress[c._id]} />
          ))}
        </div>
      )}

      <p className="mt-8 text-xs text-muted-foreground">Enrolments are remembered on this device and refreshed every time you save a lesson.</p>
    </PageContainer>
  );
}
