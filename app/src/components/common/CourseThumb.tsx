import { useState } from "react";
import type { Course } from "#lib/types";
import { initials, titleCase } from "#lib/format";
import { cn } from "#lib/utils";

const PALETTE = [
  "bg-main text-white",
  "bg-main-light text-white",
  "bg-main-soft text-main",
  "bg-sky-soft text-ink",
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function CourseThumb({ course, className }: { course: Course; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (course.thumbnail && !broken) {
    return (
      <img
        src={course.thumbnail}
        alt=""
        loading="lazy"
        onError={() => setBroken(true)}
        className={cn("aspect-video w-full object-cover", className)}
      />
    );
  }
  return (
    <div
      aria-hidden
      className={cn(
        "flex aspect-video w-full items-center justify-center font-display text-5xl font-semibold tracking-tight",
        PALETTE[hash(course.title) % PALETTE.length],
        className,
      )}
    >
      {initials(titleCase(course.title))}
    </div>
  );
}
