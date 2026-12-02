import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, SearchX, X } from "lucide-react";
import { useAuth } from "#auth/auth";
import { PageContainer, PageHeader } from "#components/PageContainer";
import { CourseCard } from "#components/common/CourseCard";
import { CardGridSkeleton, EmptyState, ErrorState } from "#components/common/StateViews";
import { Pager } from "#components/common/Pager";
import { useCoursePage } from "#hooks/useLms";
import { canAccess } from "#lib/course";
import { useProgress } from "#lib/progress";
import { cn } from "#lib/utils";

interface CoursesSearch {
  q?: string;
  scope?: "all";
  page?: number;
}

export const Route = createFileRoute("/dashboard/courses/")({
  validateSearch: (s: Record<string, unknown>): CoursesSearch => {
    const page = Math.floor(Number(s.page));
    return {
      q: typeof s.q === "string" && s.q.trim() ? s.q : undefined,
      scope: s.scope === "all" ? "all" : undefined,
      page: page > 1 ? page : undefined,
    };
  },
  component: Courses,
});

function Courses() {
  const { q, scope, page = 1 } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { department, userId } = useAuth();
  const progress = useProgress(userId);

  const [text, setText] = useState(q ?? "");
  useEffect(() => setText(q ?? ""), [q]);
  useEffect(() => {
    if (text.trim() === (q ?? "")) return;
    const t = setTimeout(() => navigate({ search: (p) => ({ ...p, q: text.trim() || undefined, page: undefined }), replace: true }), 350);
    return () => clearTimeout(t);
  }, [text, q, navigate]);

  const mineOnly = scope !== "all" && !!department;
  // The API ignores `search` whenever `department` is sent, so we send one or the other.
  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useCoursePage({
    page,
    search: q,
    department: !q && mineOnly ? department! : undefined,
  });

  // const setScope = (s: "all" | undefined) => navigate({ search: (p) => ({ ...p, scope: s, page: undefined }) });

  return (
    <PageContainer>
      <PageHeader title="Courses" sub="Free for every employee. Pick one and learn at your own pace." />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search by course title"
            aria-label="Search courses"
            className="h-12 w-full rounded-xl border border-input bg-card pl-10 pr-10 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <button onClick={() => setText("")} aria-label="Clear search" className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted">
              <X className="size-4" />
            </button>
          )}
        </div>

        {department && (
          <div role="radiogroup" aria-label="Which courses to show" className="grid grid-cols-1 gap-1 rounded-xl bg-muted p-1 sm:inline-grid">
            {[
              { v: undefined, label: "All Courses" },
              // { v: "all" as const, label: "All courses" },
            ].map((o) => {
              const active = (o.v === "all") === !mineOnly;
              return (
                <button
                  key={o.label}
                  role="radio"
                  aria-checked={active}
                  // onClick={() => setScope(o.v)}
                  className={cn("h-10 rounded-lg px-4 text-sm font-medium transition-colors", active ? "bg-card text-main shadow-sm" : "text-muted-foreground hover:text-ink")}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {q && mineOnly && (
        <p className="mb-4 text-sm text-muted-foreground">Search looks across every department. Courses you can't take are marked.</p>
      )}

      {isLoading ? (
        <CardGridSkeleton count={6} />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} title="Couldn't load courses" />
      ) : data && data.courses.length === 0 ? (
        <EmptyState
          icon={<SearchX className="size-5" />}
          title={q ? `No courses match "${q}"` : "No courses yet"}
          body={q ? "Check the spelling or try a shorter search." : "Courses will show up here as soon as they're published."}
        />
      ) : (
        data && (
          <div className="space-y-6">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {data.totalCourse} {data.totalCourse === 1 ? "course" : "courses"}
              {q ? ` for "${q}"` : ""}
            </p>
            <div className={cn("grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3", isPlaceholderData && "opacity-60")}>
              {data.courses.map((c) => (
                <CourseCard key={c._id} course={c} entry={progress[c._id]} locked={!canAccess(c, department)} />
              ))}
            </div>
            <Pager
              page={data.currentPage || page}
              totalPages={data.totalPages}
              onChange={(p) => {
                navigate({ search: (prev) => ({ ...prev, page: p > 1 ? p : undefined }) });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </div>
        )
      )}
    </PageContainer>
  );
}
