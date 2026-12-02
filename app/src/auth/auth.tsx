import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { IPublicClientApplication } from "@azure/msal-browser";
import { authConfigured, env } from "#config/env";
import { loginRequest } from "#config/msla-config";
import { isObjectId } from "#lib/format";

export interface AppUser {
  fullName: string;
  email: string;
  department: string | null;
  photoUrl: string | null;
}

type Status = "loading" | "signedOut" | "signedIn";

interface AuthValue {
  status: Status;
  user: AppUser | null;
  isDemo: boolean;
  /** Department used to scope the catalogue (profile value, or a manual override). */
  department: string | null;
  setDepartmentOverride: (d: string | null) => void;
  /** Mongo _id that the API expects as `userId`. */
  userId: string | null;
  setUserId: (id: string | null) => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);
const DEMO_KEY = "lms:demo";
const UID_KEY = "lms:userId";
const DEPT_KEY = "lms:department";

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  } catch {
    /* ignore */
  }
};

const DEMO_USER: AppUser = {
  fullName: "Demo Learner",
  email: "demo@enrolweb.local",
  department: env.DEMO_DEPARTMENT,
  photoUrl: null,
};

async function loadProfile(
  msal: IPublicClientApplication,
): Promise<AppUser | null> {
  const account = msal.getActiveAccount() ?? msal.getAllAccounts()[0];
  if (!account) return null;

  const fallback: AppUser = {
    fullName: account.name || account.username,
    email: account.username,
    department: null,
    photoUrl: null,
  };

  try {
    const token = await msal.acquireTokenSilent({ ...loginRequest, account });
    const headers = { Authorization: `Bearer ${token.accessToken}` };
    const [meRes, photoRes] = await Promise.all([
      fetch(
        "https://graph.microsoft.com/v1.0/me?$select=displayName,department,mail,userPrincipalName",
        { headers },
      ),
      fetch("https://graph.microsoft.com/v1.0/me/photo/$value", {
        headers,
      }).catch(() => null),
    ]);
    if (!meRes.ok) return fallback;
    const me = await meRes.json();


    return {
      fullName: me.displayName || fallback.fullName,
      email: me.mail || me.userPrincipalName || fallback.email,
      department: me.department || null,
      photoUrl: photoRes?.ok
        ? URL.createObjectURL(await photoRes.blob())
        : null,
    };
  } catch (e) {
    if ((e as { name?: string })?.name === "InteractionRequiredAuthError") {
      await msal.acquireTokenRedirect({ ...loginRequest, account });
      return null;
    }
    return fallback;
  }
}

export function AuthProvider({
  msal,
  children,
}: {
  msal: IPublicClientApplication | null;
  children: ReactNode;
}) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<AppUser | null>(null);
  const [userId, setUserIdState] = useState<string | null>(() => {
    const stored = read(UID_KEY);
    return stored && isObjectId(stored)
      ? stored
      : env.USER_ID && isObjectId(env.USER_ID)
        ? env.USER_ID
        : null;
  });
  const [deptOverride, setDeptOverrideState] = useState<string | null>(() =>
    read(DEPT_KEY),
  );
  const isDemo = !authConfigured || !msal;

  useEffect(() => {
    let revoke: string | null = null;
    let cancelled = false;
    (async () => {
      if (isDemo) {
        if (cancelled) return;
        if (read(DEMO_KEY) === "1") {
          setUser(DEMO_USER);
          setStatus("signedIn");
        } else setStatus("signedOut");
        return;
      }
      const profile = await loadProfile(msal!);
      if (cancelled) return;
      if (profile) {
        revoke = profile.photoUrl;
        setUser(profile);
        setStatus("signedIn");
      } else setStatus("signedOut");
    })();
    return () => {
      cancelled = true;
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [isDemo, msal]);

  const signIn = useCallback(async () => {
    if (isDemo) {
      write(DEMO_KEY, "1");
      setUser(DEMO_USER);
      setStatus("signedIn");
      return;
    }
    await msal!.loginRedirect(loginRequest);
  }, [isDemo, msal]);

  const signOut = useCallback(async () => {
    if (isDemo) {
      write(DEMO_KEY, null);
      setUser(null);
      setStatus("signedOut");
      return;
    }
    await msal!.logoutRedirect({
      postLogoutRedirectUri: window.location.origin,
    });
  }, [isDemo, msal]);

  const setUserId = useCallback((id: string | null) => {
    const next = id && isObjectId(id) ? id.trim() : null;
    write(UID_KEY, next);
    setUserIdState(
      next ?? (env.USER_ID && isObjectId(env.USER_ID) ? env.USER_ID : null),
    );
  }, []);

  const setDepartmentOverride = useCallback((d: string | null) => {
    write(DEPT_KEY, d);
    setDeptOverrideState(d);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user,
      isDemo,
      department: deptOverride || user?.department || null,
      setDepartmentOverride,
      userId,
      setUserId,
      signIn,
      signOut,
    }),
    [
      status,
      user,
      isDemo,
      deptOverride,
      userId,
      signIn,
      signOut,
      setUserId,
      setDepartmentOverride,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside <AuthProvider>");
  return v;
}
