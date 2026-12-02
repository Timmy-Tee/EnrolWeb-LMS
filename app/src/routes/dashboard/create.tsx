import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, FileText, GripVertical, Plus, Trash2, Video } from "lucide-react";
import { PageContainer, PageHeader } from "#components/PageContainer";
import { useToast } from "#components/common/Toast";
import { Button, buttonVariants } from "#components/ui/button";
import { Input } from "#components/ui/input";
import { useCreateCourse } from "#hooks/useLms";
import { friendlyError, toApiError } from "#lib/api";
import { DEPARTMENTS, type CourseType, type CreateCoursePayload, type LessonType } from "#lib/types";
import { cn } from "#lib/utils";

export const Route = createFileRoute("/dashboard/create")({ component: CreateCourse });

let uid = 0;
const nid = () => `n${++uid}`;

interface LessonDraft { id: string; title: string; type: LessonType; videoUrl: string; content: string }
interface ModuleDraft { id: string; title: string; lessons: LessonDraft[] }
interface ResourceDraft { id: string; name: string; meta: string; src: string }

const newLesson = (): LessonDraft => ({ id: nid(), title: "", type: "video", videoUrl: "", content: "" });
const newModule = (): ModuleDraft => ({ id: nid(), title: "", lessons: [newLesson()] });

const fieldCls = "h-12 text-base md:h-11 md:text-sm";
const areaCls =
  "w-full rounded-lg border border-input bg-transparent px-3 py-2.5 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

function CreateCourse() {
  const toast = useToast();
  const create = useCreateCourse();

  const [title, setTitle] = useState("");
  const [courseType, setCourseType] = useState<CourseType>("General");
  const [department, setDepartment] = useState("");
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");
  const [overview, setOverview] = useState("");
  const [aims, setAims] = useState<{ id: string; text: string }[]>([{ id: nid(), text: "" }]);
  const [modules, setModules] = useState<ModuleDraft[]>([newModule()]);
  const [resources, setResources] = useState<ResourceDraft[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<string | null>(null);

  const patchModule = (id: string, fn: (m: ModuleDraft) => ModuleDraft) => setModules((l) => l.map((m) => (m.id === id ? fn(m) : m)));
  const patchLesson = (mid: string, lid: string, p: Partial<LessonDraft>) =>
    patchModule(mid, (m) => ({ ...m, lessons: m.lessons.map((x) => (x.id === lid ? { ...x, ...p } : x)) }));

  const reset = () => {
    setTitle(""); setCourseType("General"); setDepartment(""); setDuration(""); setDescription(""); setOverview("");
    setAims([{ id: nid(), text: "" }]); setModules([newModule()]); setResources([]); setErrors({}); setCreated(null);
  };

  function validate() {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = "Give the course a title.";
    if (courseType === "Department" && !department) e.department = "Choose the department this course is for.";
    modules.forEach((m, mi) => {
      if (!m.title.trim()) e[`m${m.id}`] = `Name module ${mi + 1}.`;
      m.lessons.forEach((l, li) => {
        if (!l.title.trim()) e[`l${l.id}`] = `Name lesson ${li + 1}.`;
        else if (l.type === "video" && !l.videoUrl.trim()) e[`l${l.id}`] = "Add a video link.";
        else if (l.type === "reading" && !l.content.trim()) e[`l${l.id}`] = "Add the reading content.";
      });
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    if (!validate()) {
      toast({ tone: "error", title: "Some details need attention", body: "Fields in red explain what's missing." });
      return;
    }
    // IDs start at 1 on purpose: mark-module rejects falsy ids, so 0 would make a lesson impossible to complete.
    const payload: CreateCoursePayload = {
      title: title.trim(),
      courseType,
      department: courseType === "Department" ? department : undefined,
      description: description.trim() || undefined,
      overview: overview.trim() || undefined,
      duration: duration.trim() || undefined,
      aim: aims.filter((a) => a.text.trim()).map((a) => ({ title: a.text.trim() })),
      module: modules.map((m, mi) => ({
        moduleId: mi + 1,
        moduleTitle: m.title.trim(),
        subModules: m.lessons.map((l, li) => ({
          subModuleId: li + 1,
          subModuleTitle: l.title.trim(),
          title: l.title.trim(),
          subModuleType: l.type,
          ...(l.type === "video" ? { videoUrl: l.videoUrl.trim() } : { courseContent: l.content.trim() }),
        })),
      })),
      resources: resources.filter((r) => r.name.trim() || r.src.trim()).map(({ name, meta, src }) => ({ name: name.trim(), meta: meta.trim(), src: src.trim(), alt: name.trim() })),
    };
    try {
      const res = await create.mutateAsync(payload);
      setCreated(res.course);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (toApiError(err).code === "DUPLICATE_COURSE") setErrors((p) => ({ ...p, title: friendlyError(err) }));
      toast({ tone: "error", title: "Course wasn't created", body: friendlyError(err) });
    }
  }

  if (created)
    return (
      <PageContainer>
        <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-line bg-card p-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-ok-soft text-ok"><CheckCircle2 className="size-6" /></span>
          <h1 className="text-2xl font-semibold">Course created</h1>
          <p className="text-sm text-muted-foreground">It's now live in the course list.</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link to="/dashboard/courses" className={cn(buttonVariants(), "h-11 px-5")}>View courses</Link>
            <Button variant="outline" className="h-11 px-5" onClick={reset}>Create another</Button>
          </div>
        </div>
      </PageContainer>
    );

  return (
    <PageContainer className="max-w-3xl pb-32">
      <PageHeader title="Create a course" sub="Add the basics, then build modules and lessons." />

      <div className="space-y-6">
        <Section title="Basics">
          <Field label="Title" error={errors.title} required>
            <Input className={fieldCls} value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} placeholder="e.g. Customer service essentials" />
          </Field>

          <Field label="Who is it for?">
            <Segmented
              value={courseType}
              onChange={(v) => setCourseType(v as CourseType)}
              options={[{ v: "General", label: "Everyone" }, { v: "Department", label: "One department" }]}
            />
          </Field>

          {courseType === "Department" && (
            <Field label="Department" error={errors.department} required>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                aria-invalid={!!errors.department}
                className={cn(areaCls, "h-12 md:h-11")}
              >
                <option value="">Choose a department</option>
                {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </Field>
          )}

          <Field label="Duration" hint="Shown on the course card, e.g. “2 hours”.">
            <Input className={fieldCls} value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="2 hours" />
          </Field>
          <Field label="Short description" hint="One or two lines for the course card.">
            <textarea className={areaCls} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field label="Overview" hint="The full “About this course” text.">
            <textarea className={areaCls} rows={5} value={overview} onChange={(e) => setOverview(e.target.value)} />
          </Field>
        </Section>

        <Section title="What learners will get" hint="Each line appears in “What you'll learn”.">
          {aims.map((a, i) => (
            <div key={a.id} className="flex gap-2">
              <Input className={fieldCls} value={a.text} placeholder={`Outcome ${i + 1}`} onChange={(e) => setAims((l) => l.map((x) => (x.id === a.id ? { ...x, text: e.target.value } : x)))} aria-label={`Outcome ${i + 1}`} />
              <IconBtn label="Remove outcome" onClick={() => setAims((l) => (l.length > 1 ? l.filter((x) => x.id !== a.id) : [{ ...a, text: "" }]))} />
            </div>
          ))}
          <AddBtn onClick={() => setAims((l) => [...l, { id: nid(), text: "" }])}>Add outcome</AddBtn>
        </Section>

        <Section title="Modules and lessons" hint="Lessons are numbered automatically, in the order shown.">
          {modules.map((m, mi) => (
            <div key={m.id} className="space-y-4 rounded-2xl border border-line bg-background p-3 sm:p-4">
              <div className="flex items-start gap-2">
                <span className="mt-3 hidden text-muted-foreground sm:block"><GripVertical className="size-4" /></span>
                <Field className="flex-1" label={`Module ${mi + 1}`} error={errors[`m${m.id}`]}>
                  <Input className={fieldCls} value={m.title} onChange={(e) => patchModule(m.id, (x) => ({ ...x, title: e.target.value }))} aria-invalid={!!errors[`m${m.id}`]} placeholder="Module title" />
                </Field>
                <IconBtn className="mt-7" label="Remove module" disabled={modules.length === 1} onClick={() => setModules((l) => l.filter((x) => x.id !== m.id))} />
              </div>

              <div className="space-y-3 sm:pl-6">
                {m.lessons.map((l, li) => (
                  <div key={l.id} className="space-y-3 rounded-xl border border-line bg-card p-3">
                    <div className="flex items-start gap-2">
                      <Field className="flex-1" label={`Lesson ${li + 1}`} error={errors[`l${l.id}`]}>
                        <Input className={fieldCls} value={l.title} onChange={(e) => patchLesson(m.id, l.id, { title: e.target.value })} aria-invalid={!!errors[`l${l.id}`]} placeholder="Lesson title" />
                      </Field>
                      <IconBtn className="mt-7" label="Remove lesson" disabled={m.lessons.length === 1} onClick={() => patchModule(m.id, (x) => ({ ...x, lessons: x.lessons.filter((y) => y.id !== l.id) }))} />
                    </div>
                    <Segmented
                      value={l.type}
                      onChange={(v) => patchLesson(m.id, l.id, { type: v as LessonType })}
                      options={[{ v: "video", label: "Video", icon: <Video className="size-4" /> }, { v: "reading", label: "Reading", icon: <FileText className="size-4" /> }]}
                    />
                    {l.type === "video" ? (
                      <Input className={fieldCls} value={l.videoUrl} onChange={(e) => patchLesson(m.id, l.id, { videoUrl: e.target.value })} placeholder="Video link (YouTube, Vimeo or .mp4)" aria-label="Video link" inputMode="url" />
                    ) : (
                      <textarea className={areaCls} rows={5} value={l.content} onChange={(e) => patchLesson(m.id, l.id, { content: e.target.value })} placeholder="Write the lesson text. HTML is supported." aria-label="Reading content" />
                    )}
                  </div>
                ))}
                <AddBtn onClick={() => patchModule(m.id, (x) => ({ ...x, lessons: [...x.lessons, newLesson()] }))}>Add lesson</AddBtn>
              </div>
            </div>
          ))}
          <AddBtn onClick={() => setModules((l) => [...l, newModule()])}>Add module</AddBtn>
        </Section>

        <Section title="Resources" hint="Optional downloads or links shown on the course page.">
          {resources.map((r) => (
            <div key={r.id} className="space-y-2 rounded-xl border border-line bg-background p-3">
              <div className="flex gap-2">
                <Input className={fieldCls} value={r.name} placeholder="Name" aria-label="Resource name" onChange={(e) => setResources((l) => l.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))} />
                <IconBtn label="Remove resource" onClick={() => setResources((l) => l.filter((x) => x.id !== r.id))} />
              </div>
              <Input className={fieldCls} value={r.meta} placeholder="Details, e.g. PDF, 2 MB" aria-label="Resource details" onChange={(e) => setResources((l) => l.map((x) => (x.id === r.id ? { ...x, meta: e.target.value } : x)))} />
              <Input className={fieldCls} value={r.src} placeholder="Link" inputMode="url" aria-label="Resource link" onChange={(e) => setResources((l) => l.map((x) => (x.id === r.id ? { ...x, src: e.target.value } : x)))} />
            </div>
          ))}
          <AddBtn onClick={() => setResources((l) => [...l, { id: nid(), name: "", meta: "", src: "" }])}>Add resource</AddBtn>
        </Section>
      </div>

      <div className="safe-bottom fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-card/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:left-64">
        <div className="mx-auto flex max-w-3xl items-center justify-end gap-3">
          <Button variant="ghost" className="h-12 px-4" onClick={reset}>Clear</Button>
          <Button className="h-12 flex-1 px-6 text-base sm:flex-none" onClick={submit} disabled={create.isPending}>
            {create.isPending ? "Creating…" : "Create course"}
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-line bg-card p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, hint, error, required, className, children }: { label: string; hint?: string; error?: string; required?: boolean; className?: string; children: ReactNode }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-sm font-medium text-ink">{label}{required && <span className="text-destructive"> *</span>}</span>
      {children}
      {error ? <span role="alert" className="block text-sm text-destructive">{error}</span> : hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

function Segmented({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { v: string; label: string; icon?: ReactNode }[] }) {
  return (
    <div role="radiogroup" className="inline-grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-muted p-1">
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)}
          className={cn("flex h-10 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-colors", value === o.v ? "bg-card text-main shadow-sm" : "text-muted-foreground hover:text-ink")}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, className }: { label: string; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <Button type="button" variant="ghost" className={cn("size-12 shrink-0 px-0 text-muted-foreground hover:text-destructive md:size-11", className)} onClick={onClick} disabled={disabled} aria-label={label}>
      <Trash2 />
    </Button>
  );
}

function AddBtn({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" variant="outline" className="h-11 gap-1.5 border-dashed px-4" onClick={onClick}>
      <Plus /> {children}
    </Button>
  );
}
