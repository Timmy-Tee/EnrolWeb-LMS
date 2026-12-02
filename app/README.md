# EnrolWeb LMS: frontend

React 19, TanStack Router and Query, Tailwind 4, shadcn (base-ui). Built to follow the API in `../api`.

```bash
pnpm install            # or npm install
cp .env.example .env    # set VITE_API (+ Azure ids, or leave empty for demo mode)
pnpm dev
pnpm mock-api           # optional: fake API on :5000 that behaves like the real one, no MongoDB needed
```

The API needs `CORS_ORIGIN` to include the FE origin (e.g. `http://localhost:5173`), otherwise `config/cors.js` rejects it.

## How the FE maps to the API

| Screen | Endpoint |
|---|---|
| Dashboard stats | `GET /courses/dashboard-stats?userId` |
| Courses (search, "For me", paging) | `GET /courses/all-courses?page&limit&search|department` |
| Course page, player, my learning | `all-courses` (no "get one" endpoint, so the app loads the catalogue once and finds the course by `_id`) |
| Enrol | `POST /courses/enroll-course` (400 "Already enrolled" is treated as success) |
| Mark lesson complete | `PATCH /courses/mark-module` (200 = course finished, 201 = saved) |
| Create course | `POST /courses/create-course` (sends `module`, singular, as the controller expects) |

All HTTP lives in `src/lib/api.ts`; data hooks in `src/hooks/useLms.ts`.

## Layout

- `src/lib/progress.ts`: local progress store (see "Gaps in the API").
- `src/auth/auth.tsx`: Microsoft sign-in (lazy-loaded) or demo mode, learner ID, department.
- `src/components/AppShell.tsx`: sidebar (desktop), bottom tabs (phone), focus mode for the player.
- `src/routes/dashboard/*`: pages (file-based routes; `routeTree.gen.ts` is generated).

## Gaps in the API (the FE works around each of these)

1. **No endpoint for "my enrolments / my progress".** Progress is only visible inside `enroll-course` and `mark-module` responses, so the FE keeps a per-learner copy in localStorage and overwrites it from every response. A `GET /courses/my-courses?userId` would remove `progress.ts` entirely.
2. **No user or auth endpoints** (`userController`, `middlewares`, `services` are empty). The learner's Mongo `_id` must be supplied (`VITE_USER_ID` or Account page). Every endpoint trusts the `userId` it is sent, and `create-course` has no role check.
3. **`mark-module` blocks all progress once any course is completed.** Its "already completed" query has no `courseId` filter. Fix: add `courseId` to the `$elemMatch` on `courseStatus: "Completed"`.
4. **`all-courses` ignores `search` when `department` is set** (the `query` object is replaced). The FE sends one or the other. Fix: `query.$or = ...` instead of reassigning `query`.
5. `page` and `limit` are required (`skip(NaN)` throws). The FE always sends them.
6. `create-course` doesn't accept `thumbnail`; `studentsEnrolled` is never incremented; sorting by `createdAt` does nothing (no timestamps).
7. Duplicate check is case-sensitive but titles are stored lower-case, so a different casing fails at the unique index with a 400 (handled).
8. Module and lesson IDs must be non-zero (`!moduleId` rejects 0). The course builder numbers from 1.

## Notes

- `public/LoginBg.jpg` is 11 MB. It's only requested on large screens, but compressing it to about 300 KB is worthwhile.
- Run `pnpm install` once to refresh the lockfile (added `dompurify`).
