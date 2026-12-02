export type VideoSource =
  | { kind: "iframe"; src: string }
  | { kind: "file"; src: string }
  | { kind: "none" };

/** Turns whatever URL an admin pasted into something that can be played inline. */
export function resolveVideo(raw?: string): VideoSource {
  const url = (raw ?? "").trim();
  if (!url) return { kind: "none" };
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");

    if (host === "youtu.be") return yt(u.pathname.slice(1));
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      if (u.pathname === "/watch") return yt(u.searchParams.get("v"));
      const m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]{6,})/);
      if (m) return yt(m[2]);
    }
    if (host === "vimeo.com") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (/^\d+$/.test(id)) return { kind: "iframe", src: `https://player.vimeo.com/video/${id}` };
    }
    if (/\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i.test(u.pathname + u.search)) return { kind: "file", src: url };
    return { kind: "iframe", src: url };
  } catch {
    return { kind: "none" };
  }
}

function yt(id?: string | null): VideoSource {
  return id ? { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` } : { kind: "none" };
}
