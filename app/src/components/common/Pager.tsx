import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "#components/ui/button";

/** Numbered on wide screens, compact "Page x of y" on phones. */
export function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  const nums = new Set([1, totalPages, page - 1, page, page + 1]);
  const list = [...nums].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 sm:justify-center">
      <Button variant="outline" className="h-11 px-3 sm:h-9" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft /> <span className="sm:sr-only">Previous</span>
      </Button>

      <p className="text-sm text-muted-foreground sm:hidden">
        Page {page} of {totalPages}
      </p>

      <ul className="hidden items-center gap-1 sm:flex">
        {list.map((n, i) => (
          <li key={n} className="flex items-center gap-1">
            {i > 0 && n - list[i - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
            <Button
              variant={n === page ? "default" : "ghost"}
              className="size-9 px-0"
              aria-current={n === page ? "page" : undefined}
              onClick={() => onChange(n)}
            >
              {n}
            </Button>
          </li>
        ))}
      </ul>

      <Button variant="outline" className="h-11 px-3 sm:h-9" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        <span className="sm:sr-only">Next</span> <ChevronRight />
      </Button>
    </nav>
  );
}
