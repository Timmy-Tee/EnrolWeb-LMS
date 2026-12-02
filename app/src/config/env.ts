// Single place for every environment value the app reads.
const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export const env = {
  /** Base URL of the Express API, including the /api prefix. */
  API: (clean(import.meta.env.VITE_API) || "http://localhost:5000/api").replace(/\/+$/, ""),
  AZURE_CLIENT_ID: clean(import.meta.env.VITE_APP_AZURE_CLIENT_ID),
  AZURE_TENANT_ID: clean(import.meta.env.VITE_APP_AZURE_TENANT_ID),
  /** Mongo _id of the learner. The API has no user lookup, so this is how the FE knows "who am I". */
  USER_ID: clean(import.meta.env.VITE_USER_ID),
  /** Department used in demo mode (no Microsoft sign-in). */
  DEMO_DEPARTMENT: clean(import.meta.env.VITE_DEMO_DEPARTMENT) || "Technology / Digital Platforms",
};

/** When Azure isn't configured the app offers a demo sign-in so it can run anywhere. */
export const authConfigured = Boolean(env.AZURE_CLIENT_ID && env.AZURE_TENANT_ID);
