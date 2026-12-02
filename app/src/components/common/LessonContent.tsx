import { useMemo } from "react";
import DOMPurify from "dompurify";
import { ExternalLink, VideoOff } from "lucide-react";
import { resolveVideo } from "#lib/video";

export function VideoEmbed({ url, title }: { url?: string; title: string }) {
  const src = useMemo(() => resolveVideo(url), [url]);

  if (src.kind === "none") {
    return (
      <div className="grid aspect-video w-full place-items-center rounded-2xl border border-dashed border-line bg-card text-center text-sm text-muted-foreground">
        <div className="space-y-2 px-6">
          <VideoOff className="mx-auto size-6" />
          <p>No video has been attached to this lesson yet.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
        {src.kind === "file" ? (
          <video key={src.src} src={src.src} controls playsInline preload="metadata" className="size-full" />
        ) : (
          <iframe
            key={src.src}
            src={src.src}
            title={title}
            className="size-full"
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-main"
      >
        <ExternalLink className="size-3.5" /> Video not playing? Open it in a new tab
      </a>
    </div>
  );
}

const looksLikeHtml = (s: string) => /<\/?[a-z][\s\S]*>/i.test(s);

export function ReadingContent({ content }: { content?: string }) {
  const html = useMemo(() => {
    const raw = (content ?? "").trim();
    if (!raw) return "";
    if (looksLikeHtml(raw)) return DOMPurify.sanitize(raw, { ADD_ATTR: ["target"] });
    return raw
      .split(/\n{2,}/)
      .map((p) => `<p>${DOMPurify.sanitize(p).replace(/\n/g, "<br />")}</p>`)
      .join("");
  }, [content]);

  if (!html) return <p className="text-sm text-muted-foreground">This lesson has no reading content yet.</p>;
  return <article className="rich" dangerouslySetInnerHTML={{ __html: html }} />;
}
