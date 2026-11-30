import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { getProject, getTasks } from "@/lib/queries";
import type { TaskPriority } from "@/lib/queries";
import { NewTaskForm } from "./new-task-form";
import { KanbanBoard } from "./kanban-board";
import { DeleteProjectForm } from "./delete-project-form";
import { requireUser } from "@/lib/session";

const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

function parsePriority(value: string | string[] | undefined): TaskPriority | undefined {
  return typeof value === "string" && PRIORITIES.includes(value as TaskPriority)
    ? (value as TaskPriority)
    : undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const projectId = Number(id);

  if (!Number.isInteger(projectId) || projectId <= 0) {
    return { title: "Project not found" };
  }

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { title: "Project not found" };
  }

  const project = await getProject(userId, projectId);
  if (!project) {
    return { title: "Project not found" };
  }

  return {
    title: `${project.name} · Project Tracker`,
    description:
      project.description ??
      `Kanban board and tasks for ${project.name}.`,
  };
}

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id: userId } = await requireUser();
  const { id } = await params;
  const projectId = Number(id);

  if (!Number.isInteger(projectId) || projectId <= 0) {
    notFound();
  }

  const project = await getProject(userId, projectId);
  if (!project) {
    notFound();
  }

  const search = await searchParams;
  const priority = parsePriority(search.priority);
  const q = typeof search.q === "string" && search.q.trim() ? search.q.trim() : undefined;

  const tasks = await getTasks(userId, projectId, { priority, q });
  const percent =
    project.total_tasks > 0
      ? Math.round((project.done_tasks / project.total_tasks) * 100)
      : 0;

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 px-4 py-12 font-sans dark:bg-black">
      <main className="w-full max-w-5xl">
        <Link
          href="/"
          className="mb-6 inline-block text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          &larr; All projects
        </Link>

        <header className="mb-8 flex items-start gap-4">
          <div
            className="h-12 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: project.color ?? "#a1a1aa" }}
            aria-hidden
          />
          <div className="flex-1">
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {project.name}
            </h1>
            {project.description ? (
              <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                {project.description}
              </p>
            ) : null}
            <div className="mt-3 max-w-sm">
              <div className="mb-1 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>
                  {project.done_tasks}/{project.total_tasks} done
                </span>
                <span>{percent}%</span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          </div>
        </header>

        <NewTaskForm projectId={project.id} />

        <form
          method="get"
          className="mb-6 flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex-1">
            <label
              htmlFor="filter-q"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Search
            </label>
            <input
              id="filter-q"
              name="q"
              type="search"
              defaultValue={q ?? ""}
              placeholder="Search tasks…"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            />
          </div>
          <div className="sm:w-40">
            <label
              htmlFor="filter-priority"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Priority
            </label>
            <select
              id="filter-priority"
              name="priority"
              defaultValue={priority ?? ""}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            >
              <option value="">All</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="h-10 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Apply
            </button>
            {priority || q ? (
              <Link
                href={`/projects/${project.id}`}
                className="inline-flex h-10 items-center rounded-lg border border-zinc-300 px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Clear
              </Link>
            ) : null}
          </div>
        </form>

        <KanbanBoard projectId={project.id} tasks={tasks} />

        <div className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <DeleteProjectForm projectId={project.id} />
        </div>
      </main>
    </div>
  );
}