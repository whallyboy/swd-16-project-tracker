# Project Tracker

![CI](https://github.com/whallyboy/swd-16-project-tracker/actions/workflows/ci.yml/badge.svg)

A small project/task tracker built with the Next.js App Router, Server Components, Server Actions, and Neon Postgres.

## Features

- **Projects** with a name, description, colour, and a live progress bar (done / total).
- **Kanban board** per project with To do / Doing / Done columns.
  - Move tasks left/right with optimistic UI (`useOptimistic`) backed by a Server Action.
  - Delete tasks with a confirm prompt.
  - Priority badges and due dates, with overdue dates highlighted in red.
- **Filtering** by priority and free-text search (`?priority=high&q=design`), applied in SQL via bound parameters.
- **Stats dashboard** (`/stats`): overall totals, tasks by status and by priority, overdue task list, and completion % per project — all computed with SQL aggregates (`COUNT`, `FILTER`, `GROUP BY`) and rendered as Tailwind bar charts (no chart library).
- **Per-project metadata** via `generateMetadata`.
- Route-level `loading.tsx` skeletons and an `error.tsx` retry boundary.
- **Authentication** with Auth.js v5 (GitHub OAuth), user-scoped data, and account deletion.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, React Server Components, Server Actions, Turbopack, Cache Components)
- [React 19](https://react.dev) (`useActionState`, `useOptimistic`)
- [TypeScript](https://www.typescriptlang.org) (strict)
- [Tailwind CSS v4](https://tailwindcss.com)
- [Neon Postgres](https://neon.tech) via [`@neondatabase/serverless`](https://github.com/neondatabase/serverless)
- [Zod](https://zod.dev) for input validation
- [Auth.js v5](https://authjs.dev) (NextAuth beta) for authentication

## Authentication

### OAuth Flow (GitHub)

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant NextAuth
    participant GitHub
    participant DB

    User->>Browser: Clicks "Sign in with GitHub"
    Browser->>NextAuth: GET /api/auth/signin/github?callbackUrl=/
    NextAuth->>GitHub: 302 Redirect to github.com/login/oauth/authorize<br/>(client_id, redirect_uri, scope, state)
    GitHub->>User: Shows consent screen
    User->>GitHub: Authorizes app
    GitHub->>NextAuth: 302 Redirect to /api/auth/callback/github<br/>(code, state)
    NextAuth->>GitHub: POST github.com/login/oauth/access_token<br/>(code, client_secret)
    GitHub-->>NextAuth: Access token
    NextAuth->>GitHub: GET api.github.com/user (+ /user/emails)
    GitHub-->>NextAuth: Profile (id, name, email, avatar_url)
    NextAuth->>DB: INSERT ... ON CONFLICT (github_id) DO UPDATE
    NextAuth->>DB: SELECT id FROM users WHERE github_id = ?
    NextAuth->>NextAuth: JWT callback: store users.id in token.id
    NextAuth->>NextAuth: Session callback: attach token.id to session.user.id
    NextAuth->>Browser: Set __session cookie (JWT), 302 Redirect to callbackUrl
    Browser->>User: Shows authenticated app
```

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Neon pooled connection string (`postgresql://...`) |
| `AUTH_SECRET` | Yes | Random 32+ byte secret for JWT signing (`openssl rand -base64 32`) |
| `AUTH_GITHUB_ID` | Yes | GitHub OAuth App Client ID |
| `AUTH_GITHUB_SECRET` | Yes | GitHub OAuth App Client Secret |

### Create a GitHub OAuth App

1. Go to **GitHub Settings → Developer settings → OAuth Apps → New OAuth App**
2. Fill in:
   - **Application name**: `Project Tracker` (or your choice)
   - **Homepage URL**: `http://localhost:3000` (or your production URL)
   - **Authorization callback URL**: `http://localhost:3000/api/auth/callback/github`
3. Click **Register application**
4. Copy **Client ID** → `AUTH_GITHUB_ID`
5. Click **Generate a new client secret** → `AUTH_GITHUB_SECRET`
6. Add both to `.env.local`

### User-scoped Data

- Every query in `src/lib/queries.ts` takes `userId` and filters by `owner_id`
- Every Server Action in `src/app/actions.ts` calls `requireUser()` and includes ownership in `WHERE` clauses
- Row-count checks return errors if 0 rows affected (forbidden/not found)
- Middleware (`src/middleware.ts`) redirects unauthenticated users to `/login`
- Login page validates `callbackUrl` is relative (prevents open redirects)

## Architecture

```mermaid
flowchart TD
    Browser -->|Server Components| Page[src/app/**/page.tsx]
    Page -->|Typed queries| Queries[src/lib/queries.ts]
    Queries -->|sql`...` tagged template| DB[(Neon Postgres)]
    Browser -->|Form POST| Actions[src/app/actions.ts]
    Actions -->|Zod safeParse + sql`...`| DB
    Actions -.->|revalidatePath| Page
    Auth[Auth.js v5] -.->|Session/JWT| Page
    Auth -.->|Middleware| Browser
```

- **Reads** happen in Server Components, which call typed functions in `src/lib/queries.ts`. Those use the `sql\`...\`` tagged template so every value is sent as a bound parameter (`$1`, `$2`, …) — never string-concatenated — which prevents SQL injection.
- **Writes** go through Server Actions in `src/app/actions.ts` (`"use server"`). Each action validates `FormData` with Zod (`safeParse`), runs a parameterised `INSERT`/`UPDATE`/`DELETE`, and calls `revalidatePath` to refresh the affected routes. Task mutations are always scoped with `WHERE id = $taskId AND project_id = $projectId`, so a client cannot move or delete a task that belongs to a different project.
- `src/lib/db.ts` imports `server-only` and throws a clear error if `DATABASE_URL` is missing, so the connection string can never leak to the client bundle.
- **Auth** uses Auth.js v5 with GitHub provider, JWT sessions. `requireUser()` helper (src/lib/session.ts) enforces auth in every page and action.

## Getting started

### 1. Create a Neon database

1. Sign in at [neon.tech](https://neon.tech) and create a project/database.
2. Copy the **pooled** connection string (it looks like `postgresql://user:password@ep-xxxx-pooler.region.aws.neon.tech/dbname?sslmode=require`).

### 2. Configure the environment

```bash
cp .env.example .env.local
# then edit .env.local and set DATABASE_URL, AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET
```

`.env.local` is git-ignored and never committed.

### 3. Create the schema

Run the following against your Neon database (e.g. with the Neon SQL editor or `psql`):

```sql
CREATE TABLE users (
  id          SERIAL PRIMARY KEY,
  github_id   TEXT NOT NULL UNIQUE,
  name        TEXT,
  email       TEXT,
  image       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE projects (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color       TEXT NOT NULL DEFAULT '#6366f1',
  owner_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tasks (
  id         SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'todo'
             CHECK (status IN ('todo', 'doing', 'done')),
  priority   TEXT NOT NULL DEFAULT 'medium'
             CHECK (priority IN ('low', 'medium', 'high')),
  due_date   DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX projects_owner_idx ON projects (owner_id);
CREATE INDEX tasks_project_id_idx ON tasks (project_id);
```

### 4. Run the app

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

### Production build

```bash
npm run build
npm start
```

## Project structure

```
src/
  app/
    actions.ts                 Server Actions (create/update/delete + deleteAccount)
    loading.tsx                Route loading skeleton
    error.tsx                  Client error boundary with retry
    page.tsx                   Home: project list + "New project" form
    new-project-form.tsx       Client form (useActionState)
    settings/page.tsx          User profile + delete account
    stats/page.tsx             Aggregated stats dashboard
    projects/[id]/
      page.tsx                 Kanban board (Server Component) + filters
      kanban-board.tsx         Client board (useOptimistic moves/deletes)
      new-task-form.tsx        Client form (useActionState)
      delete-project-form.tsx  Client form (useActionState)
  lib/
    db.ts                      Neon client (server-only)
    queries.ts                 Typed read queries (user-scoped)
    validation.ts              Zod schemas + shared ActionState type
    session.ts                 requireUser() helper
  auth.ts                      NextAuth config (GitHub, JWT, callbacks)
  middleware.ts                Auth middleware (redirects to /login)
  types/next-auth.d.ts         Extended Session/JWT types
```

## Notes

- Requires a Node.js version supported by Next.js 16 and a reachable Neon database.
- All database access is server-side; no credentials are exposed to the browser.
- User data is fully scoped: projects filter by `owner_id`, tasks via `JOIN projects ON owner_id`.
- Account deletion cascades (projects, tasks) via FK `ON DELETE CASCADE`.