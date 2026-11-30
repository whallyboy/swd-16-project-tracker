import Link from "next/link";
import { getProjects } from "@/lib/queries";
import type { Project } from "@/lib/queries";
import { NewProjectForm } from "@/app/new-project-form";
import { requireUser } from "@/lib/session";

function ProgressBar({ done, total }: { done: number; total: number }) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <span>
          {done}/{total} done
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
          className="h-full rounded-full bg-emerald-500 transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="relative overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
      <div
        className="absolute inset-y-0 left-0 w-1.5"
        style={{ backgroundColor: project.color ?? "#a1a1aa" }}
        aria-hidden
      />
      <div className="flex flex-col gap-3 p-5 pl-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {project.name}
          </h2>
          <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {project.total_tasks} tasks
          </span>
        </div>
        {project.description ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {project.description}
          </p>
        ) : (
          <p className="text-sm text-zinc-400 italic dark:text-zinc-600">
            No description
          </p>
        )}
        <ProgressBar done={project.done_tasks} total={project.total_tasks} />
      </div>
    </article>
  );
}

export default async function Home() {
  const { id: userId } = await requireUser();
  const projects = await getProjects(userId);

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 px-4 py-12 font-sans dark:bg-black">
      <main className="w-full max-w-4xl">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Projects
          </h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            Track progress across all your projects.
          </p>
        </header>

        <NewProjectForm />

        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-zinc-600 dark:text-zinc-400">
              No projects yet. Create your first project to get started.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500"
              >
                <ProjectCard project={project} />
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}