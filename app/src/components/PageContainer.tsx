import type { ReactNode } from "react";
import { cn } from "#lib/utils";

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8", className)}>{children}</div>;
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-7">
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {sub && <p className="max-w-xl text-sm text-muted-foreground sm:text-base">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
