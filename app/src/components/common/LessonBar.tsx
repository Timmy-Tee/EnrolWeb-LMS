import { cn } from "#lib/utils";
import type { Lesson } from "#lib/course";

export type Step = "done" | "current" | "todo";

export function stepsFor(lessons: Lesson[], done: Set<string>, currentKey?: string): Step[] {
  return lessons.map((l) => (done.has(l.key) ? "done" : l.key === currentKey ? "current" : "todo"));
}

/**
 * One segment per lesson, so the bar shows the real shape of the course, not just a percentage.
 * Long courses fall back to a continuous bar.
 */
export function LessonBar({ steps, className, thick }: { steps: Step[]; className?: string; thick?: boolean }) {
  if (!steps.length) return null;
  const done = steps.filter((s) => s === "done").length;
  const label = `${done} of ${steps.length} lessons complete`;
  const h = thick ? "h-2" : "h-1.5";

  if (steps.length > 36) {
    return (
      <div role="img" aria-label={label} className={cn("w-full rounded-full bg-main/15", h, className)}>
        <div className={cn("rounded-full bg-main", h)} style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("grid w-full gap-[3px]", className)}
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    >
      {steps.map((s, i) => (
        <span
          key={i}
          className={cn(
            "rounded-full transition-colors",
            h,
            s === "done" && "bg-main",
            s === "current" && "bg-main-light",
            s === "todo" && "bg-main/15",
          )}
        />
      ))}
    </div>
  );
}
