import type { ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "#components/ui/button";
import { Skeleton } from "#components/ui/skeleton";
import { friendlyError } from "#lib/api";

export function ErrorState({ error, onRetry, title = "We couldn't load this" }: { error: unknown; onRetry?: () => void; title?: string }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-card px-6 py-12 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-warn-soft text-warn">
        <AlertTriangle className="size-5" />
      </span>
      <div className="space-y-1">
        <p className="font-semibold text-ink">{title}</p>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">{friendlyError(error)}</p>
      </div>
      {onRetry && (
        <Button variant="outline" className="h-10 px-4" onClick={onRetry}>
          <RefreshCw /> Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-card/60 px-6 py-12 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-main-soft text-main">{icon}</span>
      <div className="space-y-1">
        <p className="font-semibold text-ink">{title}</p>
        {body && <p className="mx-auto max-w-md text-sm text-muted-foreground">{body}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy aria-label="Loading courses">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-line bg-card">
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="space-y-3 p-4">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSpinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid min-h-[50dvh] place-items-center" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="size-5 animate-spin rounded-full border-2 border-main/20 border-t-main" />
        {label}…
      </div>
    </div>
  );
}
