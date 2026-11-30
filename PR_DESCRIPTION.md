# Pull Request: feature/auth → main

## What
Adds authentication with Auth.js v5 (NextAuth beta) using GitHub OAuth to Project Tracker.

### Files Added
- `src/auth.ts` — NextAuth config with GitHub provider, JWT strategy, callbacks
- `src/types/next-auth.d.ts` — Extended Session/JWT types (`user.id`)
- `src/app/api/auth/[...nextauth]/route.ts` — Auth route handlers (GET/POST)
- `src/app/components/UserMenu.tsx` — Navbar avatar/name + Sign out or Sign in button
- `src/app/login/page.tsx` — Branded sign-in card with GitHub OAuth
- `src/middleware.ts` — Edge middleware redirecting unauthenticated users to `/login`
- `src/lib/session.ts` — `requireUser()` helper for defence-in-depth auth checks
- `src/app/settings/page.tsx` — Profile page with "Delete my account" action
- `src/app/actions.ts` — Added `deleteAccount` Server Action
- `db/migrations/002_assign_ownerless_projects.sql` — One-off migration for existing projects

### Files Modified
- `src/lib/queries.ts` — All queries now take `userId` and filter by `owner_id`
- `src/app/actions.ts` — All actions call `requireUser()`, ownership in WHERE clauses, row-count checks
- `src/app/page.tsx`, `src/app/stats/page.tsx`, `src/app/projects/[id]/page.tsx` — Call `requireUser()` and pass `userId` to queries

## Why
- Users need to sign in to create/manage their own projects and tasks
- Data must be isolated per user (multi-tenant)
- Defence in depth: middleware (edge) + `requireUser()` (Node.js) because Server Actions bypass middleware
- Account deletion is a GDPR/privacy requirement

## How to Test
1. `cp .env.example .env.local` and fill in `DATABASE_URL`, `AUTH_SECRET` (`openssl rand -base64 32`), `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`
2. Run schema migrations (users, projects with `owner_id`, tasks)
3. `npm run dev`
4. Visit `/` → redirected to `/login`
5. Click "Continue with GitHub" → authorize → redirected back to `/`
6. Create a project → verify `owner_id` in DB
6. Open incognito → create different project → verify isolation
7. Visit `/settings` → see profile → type "DELETE" → confirm → signed out, data cascaded
8. `npm run lint` and `npm run build` — both pass

## Security Notes
| Control | Implementation |
|---------|----------------|
| **Middleware** | Edge middleware redirects unauthenticated to `/login?callbackUrl=...` |
| **Server-side checks** | `requireUser()` in every page + Server Action (defence in depth) |
| **Query scoping** | All queries filter by `owner_id = $userId` |
| **Mutation scoping** | All UPDATE/DELETE include `AND owner_id = $userId` + row-count verification |
| **Open redirect prevention** | `callbackUrl` validated as relative path only |
| **Cascading deletes** | FK `ON DELETE CASCADE` on projects/tasks |
| **Secrets** | Only in `.env.local` (git-ignored); `.env.example` has placeholders |

## Checklist
- [x] `npm run lint` passes (0 errors)
- [x] `npm run build` passes
- [x] All queries scoped to user
- [x] All actions verify ownership + row count
- [x] Middleware + requireUser defence in depth
- [x] callbackUrl open redirect prevention
- [x] README updated with auth section
- [x] .env.example has AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET