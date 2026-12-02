import { useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, LogOut, Plug } from "lucide-react";
import { useAuth } from "#auth/auth";
import { PageContainer, PageHeader } from "#components/PageContainer";
import { UserAvatar } from "#components/common/UserAvatar";
import { useToast } from "#components/common/Toast";
import { Button } from "#components/ui/button";
import { Input } from "#components/ui/input";
import { env } from "#config/env";
import { friendlyError, getDashboardStats } from "#lib/api";
import { isObjectId } from "#lib/format";
import { DEPARTMENTS } from "#lib/types";

export const Route = createFileRoute("/dashboard/account")({ component: Account });

function Account() {
  const { user, userId, setUserId, department, setDepartmentOverride, signOut, isDemo } = useAuth();
  const toast = useToast();
  const [idText, setIdText] = useState(userId ?? "");
  const [testing, setTesting] = useState(false);
  const valid = isObjectId(idText);

  const save = () => {
    if (!valid) return;
    setUserId(idText.trim());
    toast({ tone: "success", title: "Learner ID saved" });
  };

  const test = async () => {
    if (!userId) return toast({ tone: "error", title: "Save a learner ID first" });
    setTesting(true);
    try {
      const s = await getDashboardStats(userId);
      toast({ tone: "success", title: "API is reachable", body: `${s.inProgress} in progress, ${s.completed} completed.` });
    } catch (e) {
      toast({ tone: "error", title: "API check failed", body: friendlyError(e) });
    } finally {
      setTesting(false);
    }
  };

  return (
    <PageContainer className="max-w-2xl space-y-6">
      <PageHeader title="Account" />

      <section className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4 sm:p-6">
        <UserAvatar name={user?.fullName} src={user?.photoUrl} className="size-14 text-base" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-ink">{user?.fullName}</p>
          <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
          {isDemo && <p className="mt-1 text-xs text-warn">Demo mode: Microsoft sign-in isn't configured.</p>}
        </div>
      </section>

      <Card title="Learner ID" hint="The API identifies learners by their database ID and has no sign-in lookup, so enter yours here. It's needed to enrol, save lessons and load your stats.">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={idText}
            onChange={(e) => setIdText(e.target.value)}
            placeholder="24-character ID"
            spellCheck={false}
            autoCapitalize="off"
            aria-invalid={!!idText && !valid}
            aria-label="Learner ID"
            className="h-12 font-mono text-base md:h-11 md:text-sm"
          />
          <Button className="h-12 px-5 md:h-11" onClick={save} disabled={!valid || idText.trim() === userId}>Save</Button>
        </div>
        {idText && !valid && <p role="alert" className="text-sm text-destructive">An ID is 24 letters and numbers (0–9, a–f).</p>}
        {userId && (
          <p className="flex items-center gap-1.5 text-sm text-ok"><CheckCircle2 className="size-4" /> Using {userId.slice(0, 6)}…{userId.slice(-4)}</p>
        )}
      </Card>

      <Card title="Department" hint="Controls which courses show under “For me”. The server decides who may actually enrol, using the department saved on your user record.">
        <select
          value={department ?? ""}
          onChange={(e) => setDepartmentOverride(e.target.value || null)}
          aria-label="Department"
          className="h-12 w-full rounded-lg border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:h-11 md:text-sm"
        >
          <option value="">{user?.department ? `From Microsoft profile: ${user.department}` : "Not set"}</option>
          {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </Card>

      <Card title="Connection" hint={`Talking to ${env.API}`}>
        <Button variant="outline" className="h-11 gap-2 px-4" onClick={test} disabled={testing}>
          <Plug /> {testing ? "Checking…" : "Check API connection"}
        </Button>
      </Card>

      <Button variant="outline" className="h-12 w-full gap-2 sm:w-auto sm:px-6" onClick={signOut}>
        <LogOut /> Sign out
      </Button>
    </PageContainer>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border border-line bg-card p-4 sm:p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
