import type { ReactNode } from "react";
import { cn } from "#lib/utils";

const tones = {
  neutral: "bg-muted text-muted-foreground",
  brand: "bg-main-soft text-main",
  sky: "bg-sky-soft text-[#0B6F99]",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
};

export function Chip({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: keyof typeof tones;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium leading-none",
        tones[tone],
        className,
      )}
    >
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}
