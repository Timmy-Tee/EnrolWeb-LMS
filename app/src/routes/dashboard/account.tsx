import { type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useAuth } from "#auth/auth";
import { PageContainer, PageHeader } from "#components/PageContainer";
import { UserAvatar } from "#components/common/UserAvatar";

import { Button } from "#components/ui/button";
export const Route = createFileRoute("/dashboard/account")({
  component: Account,
});

function Account() {
  const {
    user,
    department,
    signOut,
    isDemo,
  } = useAuth();


  return (
    <PageContainer className="max-w-2xl space-y-6">
      <PageHeader title="Account" />

      <section className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4 sm:p-6">
        <UserAvatar
          name={user?.fullName}
          src={user?.photoUrl}
          className="size-14 text-base"
        />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-ink">
            {user?.fullName}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {user?.email}
          </p>
          {isDemo && (
            <p className="mt-1 text-xs text-warn">
              Demo mode: Microsoft sign-in isn't configured.
            </p>
          )}
        </div>
      </section>

      <Card
        title="Department"
        hint="Controls which courses show under “For me”. The server decides who may actually enrol, using the department saved on your user record."
      >
        <p className="flex items-center gap-1.5 text-sm text-main">
          {department || user?.department || "Not set"}
        </p>
      </Card>

      <Button
        variant="outline"
        className="h-12 w-full gap-2 sm:w-auto sm:px-6"
        onClick={signOut}
      >
        <LogOut /> Sign out
      </Button>
    </PageContainer>
  );
}

function Card({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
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
