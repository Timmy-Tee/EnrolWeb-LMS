import { createRootRoute, Link, Outlet } from "@tanstack/react-router";

export const Route = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: () => (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="space-y-3">
        <p className="text-5xl font-semibold text-main">404</p>
        <p className="text-muted-foreground">We couldn't find that page.</p>
        <Link to="/dashboard" className="inline-block rounded-xl bg-main px-5 py-3 text-sm font-medium text-white">
          Go to dashboard
        </Link>
      </div>
    </div>
  ),
});
