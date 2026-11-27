# Project Tracker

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

## Stack

- [Next.js 16](https://nextjs.org) (App Router, React Server Components, Server Actions, Turbopack, Cache Components)
- [React 19](https://react.dev) (`useActionState`, `useOptimistic`)
- [TypeScript](https://www.typescriptlang.org) (strict)
- [Tailwind CSS v4](https://tailwindcss.com)
- [Neon Postgres](https://neon.tech) via [`@neondatabase/serverless`](https://github.com/neondatabase/serverless)
- [Zod](https://zod.dev) for input validation

## Architecture

```
Browser
  │  (Server Components render HTML; Server Actions handle writes)
  ▼
src/app/**/page.tsx        Server Components (async, read data)
  │
  ▼
src/lib/queries.ts         Typed query functions (tagged-template sql`...`)
  │
  ▼
src/lib/db.ts              neon(process.env.DATABASE_URL)  ──►  Neon Postgres
```

- **Reads** happen in Server Components, which call typed functions in `src/lib/queries.ts`. Those use the `sql\`...\`` tagged template so every value is sent as a bound parameter (`$1`, `$2`, …) — never string-concatenated — which prevents SQL injection.
- **Writes** go through Server Actions in `src/app/actions.ts` (`"use server"`). Each action validates `FormData` with Zod (`safeParse`), runs a parameterised `INSERT`/`UPDATE`/`DELETE`, and calls `revalidatePath` to refresh the affected routes. Task mutations are always scoped with `WHERE id = $taskId AND project_id = $projectId`, so a client cannot move or delete a task that belongs to a different project.
- `src/lib/db.ts` imports `server-only` and throws a clear error if `DATABASE_URL` is missing, so the connection string can never leak to the client bundle.

## Getting started

### 1. Create a Neon database

1. Sign in at [neon.tech](https://neon.tech) and create a project/database.
2. Copy the **pooled** connection string (it looks like `postgresql://user:password@ep-xxxx-pooler.region.aws.neon.tech/dbname?sslmode=require`).

### 2. Configure the environment

```bash
cp .env.example .env.local
# then edit .env.local and set DATABASE_URL to your Neon connection string
```

`.env.local` is git-ignored and never committed.

### 3. Create the schema

Run the following against your Neon database (e.g. with the Neon SQL editor or `psql`):

```sql
CREATE TABLE projects (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color       TEXT NOT NULL DEFAULT '#6366f1',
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
    actions.ts                 Server Actions (create/update/delete)
    loading.tsx                Route loading skeleton
    error.tsx                  Client error boundary with retry
    page.tsx                   Home: project list + "New project" form
    new-project-form.tsx       Client form (useActionState)
    stats/page.tsx             Aggregated stats dashboard
    projects/[id]/
      page.tsx                 Kanban board (Server Component) + filters
      kanban-board.tsx         Client board (useOptimistic moves/deletes)
      new-task-form.tsx        Client form (useActionState)
      delete-project-form.tsx  Client form (useActionState)
  lib/
    db.ts                      Neon client (server-only)
    queries.ts                 Typed read queries
    validation.ts              Zod schemas + shared ActionState type
```

## Notes

- Requires a Node.js version supported by Next.js 16 and a reachable Neon database.
- All database access is server-side; no credentials are exposed to the browser.