import { useEffect, useState, type FormEvent } from "react";
import {
  Link,
  Navigate,
  Outlet,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import {
  BookOpen,
  // FilePlus2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Search,
  UserRound,
} from "lucide-react";
import { useAuth } from "#auth/auth";
import { Button } from "#components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#components/ui/dropdown-menu";
import { UserAvatar } from "#components/common/UserAvatar";
import { PageSpinner } from "#components/common/StateViews";
import { cn } from "#lib/utils";
import { http } from "#lib/api";

const NAV = [
  {
    to: "/dashboard",
    label: "Dashboard",
    short: "Home",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    to: "/dashboard/courses",
    label: "Courses",
    short: "Courses",
    icon: BookOpen,
    exact: false,
  },
  {
    to: "/dashboard/my-learning",
    label: "My learning",
    short: "Learning",
    icon: GraduationCap,
    exact: false,
  },
  // {
  //   to: "/dashboard/create",
  //   label: "Create course",
  //   short: "Create",
  //   icon: FilePlus2,
  //   exact: false,
  // },
  {
    to: "/dashboard/account",
    label: "Account",
    short: "Account",
    icon: UserRound,
    exact: false,
  },
] as const;

export function AppShell() {
  const { status, setUserId } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const focus = /\/learn\/?$/.test(pathname); // player gets the whole screen
  const { user } = useAuth();

  async function fetchUserData() {
    const data = await http.get("/user/userId", {
      params: {
        fullName: user?.fullName,
        email: user?.email,
        department: user?.department || null,
        profilePicture: user?.photoUrl || null,
      },
    });

    if (!data) {
      console.warn("API returned invalid userId", data);
      // return <PageSpinner label="Error" />;
    }
    setUserId(data?.data?.userId);
  }

  useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  if (status === "loading") return <PageSpinner label="Signing you in" />;
  if (status === "signedOut") return <Navigate to="/" />;
  if (focus) return <Outlet />;

  return (
    <div className="min-h-dvh lg:pl-64">
      <Sidebar />
      <TopBar />
      <main className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}

function Logo({ className }: { className?: string }) {
  return (
    <img
      src="/logo.png"
      alt="EnrolWeb"
      className={cn("h-8 w-auto", className)}
    />
  );
}

function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-card lg:flex">
      <div className="px-6 pb-4 pt-6">
        <Link to="/dashboard" aria-label="EnrolWeb home">
          <Logo className="h-9" />
        </Link>
      </div>
      <nav aria-label="Main" className="flex-1 space-y-1 px-3 py-2">
        {NAV.map(({ to, label, icon: Icon, exact }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact }}
            className="flex h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-ink"
            activeProps={{
              className: "bg-main-soft !text-main",
              "aria-current": "page",
            }}
          >
            <Icon className="size-[1.15rem]" />
            {label}
          </Link>
        ))}
      </nav>
      <SidebarUser />
    </aside>
  );
}

function SidebarUser() {
  const { user, signOut } = useAuth();
  return (
    <div className="border-t border-line p-4">
      <div className="flex items-center gap-3">
        <UserAvatar name={user?.fullName} src={user?.photoUrl} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">
            {user?.fullName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {user?.department || user?.email}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={signOut}
          aria-label="Sign out"
        >
          <LogOut />
        </Button>
      </div>
    </div>
  );
}

function TopBar() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate({
      to: "/dashboard/courses",
      search: { q: q.trim() || undefined },
    });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6 lg:h-16 lg:px-8">
        <Link to="/dashboard" className="lg:hidden" aria-label="EnrolWeb home">
          <Logo />
        </Link>

        <form
          onSubmit={submit}
          role="search"
          className="relative ml-auto hidden w-full max-w-sm md:block lg:ml-0"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search courses"
            aria-label="Search courses"
            className="h-10 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
          />
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-auto lg:hidden">
          <Link
            to="/dashboard/courses"
            className="grid size-10 place-items-center rounded-full hover:bg-muted md:hidden"
            aria-label="Search courses"
          >
            <Search className="size-5" />
          </Link>
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}

function AccountMenu() {
  const { user, signOut } = useAuth();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label="Account menu"
      >
        <UserAvatar
          name={user?.fullName}
          src={user?.photoUrl}
          className="size-10"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="space-y-0.5 py-2">
            <span className="block truncate text-sm font-semibold text-ink">
              {user?.fullName}
            </span>
            <span className="block truncate text-xs font-normal text-muted-foreground">
              {user?.email}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            render={<Link to="/dashboard/account" />}
            className="h-10"
          >
            <UserRound /> Account
          </DropdownMenuItem>
          <DropdownMenuItem onClick={signOut} className="h-10">
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur lg:hidden"
    >
      <ul className={ `mx-auto grid max-w-xl grid-cols-4`}>
        {NAV.map(({ to, short, icon: Icon, exact }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact }}
              className="flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-medium text-muted-foreground"
              activeProps={{ className: "!text-main", "aria-current": "page" }}
            >
              <Icon className="size-[1.35rem]" />
              {short}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
