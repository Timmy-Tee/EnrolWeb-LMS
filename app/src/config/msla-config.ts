import type { AuthenticationResult, Configuration, IPublicClientApplication, RedirectRequest } from "@azure/msal-browser";
import { authConfigured, env } from "./env";

export const msalConfig: Configuration = {
  auth: {
    clientId: env.AZURE_CLIENT_ID,
    authority: `https://login.microsoftonline.com/${env.AZURE_TENANT_ID}`,
    redirectUri: window.location.origin,
    postLogoutRedirectUri: window.location.origin,
  },
  cache: { cacheLocation: "sessionStorage" },
};

export const loginRequest: RedirectRequest = { scopes: ["User.Read"] };

/**
 * Returns null when Azure isn't configured (demo mode).
 * MSAL is imported lazily so demo / signed-out visitors never download it.
 */
export async function initializeMsal(): Promise<IPublicClientApplication | null> {
  if (!authConfigured) return null;

  const { createStandardPublicClientApplication, EventType } = await import("@azure/msal-browser");
  const instance = await createStandardPublicClientApplication(msalConfig);
  const redirect = await instance.handleRedirectPromise();

  if (redirect?.account) {
    instance.setActiveAccount(redirect.account);
  } else if (!instance.getActiveAccount()) {
    const [first] = instance.getAllAccounts();
    if (first) instance.setActiveAccount(first);
  }

  instance.addEventCallback((event) => {
    if (event.eventType === EventType.LOGIN_SUCCESS && event.payload) {
      instance.setActiveAccount((event.payload as AuthenticationResult).account);
    }
  });
  return instance;
}
