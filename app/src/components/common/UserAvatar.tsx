import { initials } from "#lib/format";
import { cn } from "#lib/utils";

export function UserAvatar({ name, src, className }: { name?: string; src?: string | null; className?: string }) {
  return src ? (
    <img src={src} alt="" className={cn("size-9 rounded-full object-cover", className)} />
  ) : (
    <span aria-hidden className={cn("grid size-9 place-items-center rounded-full bg-main text-xs font-semibold text-white", className)}>
      {initials(name)}
    </span>
  );
}
