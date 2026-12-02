import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useAuth } from "#auth/auth";
import { MicrosoftLogo } from "#components/MicrosoftLogo";
import { Button } from "#components/ui/button";
import { PageSpinner } from "#components/common/StateViews";

export const Route = createFileRoute("/")({ component: Login });

function Login() {
  const { status, signIn, isDemo } = useAuth();
  if (status === "loading") return <PageSpinner label="Loading" />;
  if (status === "signedIn") return <Navigate to="/dashboard" />;

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <section className="flex flex-col justify-center gap-8 px-6 py-10 sm:px-12 lg:px-20">
        <img src="/logo.png" alt="EnrolWeb" className="h-10 w-auto self-start" />

        <div className="max-w-md space-y-2">
          <h1 className="text-4xl font-semibold sm:text-5xl">Welcome back</h1>
          <p className="text-base text-muted-foreground">
            {isDemo
              ? "Microsoft sign-in isn't configured here, so you can explore in demo mode."
              : "Use your company Microsoft account to pick up your courses."}
          </p>
        </div>

        <div className="max-w-md space-y-4">
          <Button className="h-12 w-full gap-3 text-base" onClick={signIn}>
            {isDemo ? "Continue in demo mode" : (<><MicrosoftLogo className="size-5" /> Sign in with Microsoft</>)}
          </Button>
          <p className="text-xs text-muted-foreground">All courses are free for employees. Your progress is saved automatically.</p>
        </div>
      </section>

      {/* Image only loads on large screens – the file is heavy, so phones never download it */}
      <div aria-hidden className="hidden bg-cover bg-center lg:block" style={{ backgroundImage: 'url("/LoginBg.jpg")' }} />
    </div>
  );
}
