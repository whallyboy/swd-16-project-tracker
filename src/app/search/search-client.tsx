"use client";

import { useActionState, useEffect } from "react";
import { globalSearch } from "@/app/actions";
import type { ActionState } from "@/lib/validation";
import type { GlobalSearchResults } from "@/lib/queries";

const initialState: ActionState = { ok: true };

interface SearchFormProps {
  query: string;
  results?: GlobalSearchResults;
}

export function SearchClient({ query, results: initialResults }: SearchFormProps) {
  const [state, action, pending] = useActionState(globalSearch, initialState);
  const error = !state.ok ? state.errors.q?.[0] : undefined;
  const results = (state.ok && "results" in state ? (state as { ok: true; results: GlobalSearchResults }).results : initialResults);

  useEffect(() => {
    if (query && (!state.ok || !("results" in state))) {
      const formData = new FormData();
      formData.set("q", query);
      action(formData);
    }
  }, [query, state.ok, state, action]);

  return (
    <>
      <form action={action} className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="global-search" className="sr-only">
            Search projects and tasks
          </label>
          <input
            id="global-search"
            name="q"
            type="search"
            placeholder="Search projects and tasks&hellip;"
            defaultValue={query}
            className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-base text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            autoFocus
          />
          {error && <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">{error}</p>}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="h-12 w-full sm:w-auto shrink-0 rounded-lg bg-zinc-900 px-6 text-base font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? "Searching&hellip;" : "Search"}
        </button>
        <a
          href="/search"
          className="h-12 w-full sm:w-auto shrink-0 inline-flex items-center justify-center rounded-lg border border-zinc-300 px-6 text-base font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          Clear
        </a>
      </form>

      <SearchResults results={results} query={query} />
    </>
  );
}

const STATUS_LABELS: Record<"todo" | "doing" | "done", string> = {
  todo: "To do",
  doing: "Doing",
  done: "Done",
};

const PRIORITY_STYLES: Record<"low" | "medium" | "high", string> = {
  high: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  low: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
};

function SearchResults({ results, query }: { results?: GlobalSearchResults; query: string }) {
  if (!results) return null;

  const { projects, tasks } = results;
  const total = projects.length + tasks.length;

  if (total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-zinc-600 dark:text-zinc-400">
          No results for <span className="font-medium italic">{query}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Found <span className="font-semibold text-zinc-900 dark:text-zinc-50">{total}</span> result{total !== 1 ? "s" : ""} for <span className="font-medium italic">{query}</span>
      </p>

      {projects.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <svg className="h-5 w-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            Projects ({projects.length})
          </h2>
          <div className="flex flex-col gap-3">
            {projects.map((project) => (
              <ProjectResult key={project.id} project={project} />
            ))}
          </div>
        </section>
      )}

      {tasks.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <svg className="h-5 w-5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            Tasks ({tasks.length})
          </h2>
          <div className="flex flex-col gap-3">
            {tasks.map((task) => (
              <TaskResult key={task.id} task={task} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ProjectResult({ project }: { project: GlobalSearchResults["projects"][0] }) {
  return (
    <a
      href={`/projects/${project.id}`}
      className="block rounded-xl border border-zinc-200 bg-white p-5 shadow-sm hover:border-zinc-300 transition-colors dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
    >
      <div className="flex items-start gap-4">
        <div
          className="h-12 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: project.color ?? "#a1a1aa" }}
          aria-hidden
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
              Project
            </span>
            {project.match_type === "name" && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                Name match
              </span>
            )}
            {project.match_type === "description" && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                Description match
              </span>
            )}
          </div>
          <h3 className="mt-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            <span dangerouslySetInnerHTML={{ __html: project.match_snippet }} />
          </h3>
          {project.description && project.match_type === "description" && (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
              <span dangerouslySetInnerHTML={{ __html: project.match_snippet }} />
            </p>
          )}
        </div>
      </div>
    </a>
  );
}

function TaskResult({ task }: { task: GlobalSearchResults["tasks"][0] }) {
  return (
    <a
      href={`/projects/${task.project_id}`}
      className="block rounded-xl border border-zinc-200 bg-white p-5 shadow-sm hover:border-zinc-300 transition-colors dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
    >
      <div className="flex items-start gap-4">
        <div
          className="h-12 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: task.project_color ?? "#a1a1aa" }}
          aria-hidden
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
              Task
            </span>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${PRIORITY_STYLES[task.priority]}`}>
              {task.priority}
            </span>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
              task.status === "done"
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                : task.status === "doing"
                ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            }`}>
              {STATUS_LABELS[task.status]}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50 truncate">
            <span dangerouslySetInnerHTML={{ __html: task.match_snippet }} />
          </h3>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            In <span className="font-medium text-zinc-700 dark:text-zinc-300">{task.project_name}</span>
            {task.due_date && (
              <>
                {" &middot; "}
                <span className={task.due_date < new Date().toISOString().slice(0, 10) ? "font-semibold text-red-600 dark:text-red-400" : ""}>
                  Due {task.due_date}
                </span>
              </>
            )}
          </p>
        </div>
      </div>
    </a>
  );
}