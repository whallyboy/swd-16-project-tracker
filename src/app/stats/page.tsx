import Link from "next/link";
import { getStats, getProjectCompletion } from "@/lib/queries";
import { requireUser } from "@/lib/session";

function Bar({
  label,
  count,
  total,
  barClass,
}: {
  label: string;
  count: number;
  total: number;
  barClass: string;
}) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 text-sm text-zinc-600 dark:text-zinc-400">
        {label}
      </span>
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className={`h-full rounded-full ${barClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="w-16 shrink-0 text-right text-sm tabular-nums text-zinc-700 dark:text-zinc-300">
        {count}
      </span>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <p
        className={`mt-2 text-3xl font-semibold tabular-nums ${
          accent ?? "text-zinc-900 dark:text-zinc-50"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export default async function StatsPage() {
  const { id: userId } = await requireUser();
  const [{ overview, overdue }, projectCompletion] = await Promise.all([
    getStats(userId),
    getProjectCompletion(userId),
  ]);

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 px-4 py-12 font-sans dark:bg-black">
      <main className="w-full max-w-4xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Stats
            </h1>
            <p className="mt-1 text-zinc-600 dark:text-zinc-400">
              Aggregate metrics across all projects.
            </p>
          </div>
          <Link
            href="/"
            className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            &larr; Projects
          </Link>
        </header>

        <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Projects" value={overview.total_projects} />
          <StatCard label="Total tasks" value={overview.total_tasks} />
          <StatCard
            label="Completed"
            value={overview.done}
            accent="text-emerald-600 dark:text-emerald-400"
          />
          <StatCard
            label="Overdue"
            value={overview.overdue}
            accent={
              overview.overdue > 0
                ? "text-red-600 dark:text-red-400"
                : undefined
            }
          />
        </section>

        <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Tasks by status
            </h2>
            <div className="flex flex-col gap-3">
              <Bar
                label="To do"
                count={overview.todo}
                total={overview.total_tasks}
                barClass="bg-zinc-400 dark:bg-zinc-500"
              />
              <Bar
                label="Doing"
                count={overview.doing}
                total={overview.total_tasks}
                barClass="bg-amber-500"
              />
              <Bar
                label="Done"
                count={overview.done}
                total={overview.total_tasks}
                barClass="bg-emerald-500"
              />
            </div>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Tasks by priority
            </h2>
            <div className="flex flex-col gap-3">
              <Bar
                label="High"
                count={overview.high}
                total={overview.total_tasks}
                barClass="bg-red-500"
              />
              <Bar
                label="Medium"
                count={overview.medium}
                total={overview.total_tasks}
                barClass="bg-amber-500"
              />
              <Bar
                label="Low"
                count={overview.low}
                total={overview.total_tasks}
                barClass="bg-sky-500"
              />
            </div>
          </section>
        </div>

        <section className="mb-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Completion by project
          </h2>
          {projectCompletion.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              No projects yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {projectCompletion.map((project) => {
                const percent =
                  project.total > 0
                    ? Math.round((project.done / project.total) * 100)
                    : 0;
                return (
                  <div key={project.id} className="flex items-center gap-3">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: project.color ?? "#a1a1aa" }}
                      aria-hidden
                    />
                    <span className="w-32 shrink-0 truncate text-sm text-zinc-700 dark:text-zinc-300">
                      {project.name}
                    </span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="w-24 shrink-0 text-right text-sm tabular-nums text-zinc-700 dark:text-zinc-300">
                      {project.done}/{project.total} ({percent}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Overdue tasks
          </h2>
          {overdue.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Nothing overdue. Nice work.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
              {overdue.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <Link
                    href={`/projects/${task.project_id}`}
                    className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-800 hover:underline dark:text-zinc-200"
                  >
                    {task.title}
                  </Link>
                  <span className="shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-300">
                    {task.due_date}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}