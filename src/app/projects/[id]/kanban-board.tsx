"use client";

import { useOptimistic, useTransition } from "react";
import { updateTaskStatus, deleteTask } from "@/app/actions";
import type { Task, TaskStatus } from "@/lib/queries";

type Column = { status: TaskStatus; title: string };

const COLUMNS: Column[] = [
  { status: "todo", title: "To do" },
  { status: "doing", title: "Doing" },
  { status: "done", title: "Done" },
];

const PRIORITY_STYLES: Record<Task["priority"], string> = {
  high: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  medium:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  low: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
};

type OptimisticAction =
  | { type: "move"; id: number; status: TaskStatus }
  | { type: "delete"; id: number };

function reducer(state: Task[], action: OptimisticAction): Task[] {
  switch (action.type) {
    case "move":
      return state.map((task) =>
        task.id === action.id ? { ...task, status: action.status } : task,
      );
    case "delete":
      return state.filter((task) => task.id !== action.id);
  }
}

function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function isOverdue(dueDate: string | null): boolean {
  if (!dueDate) return false;
  return dueDate < todayISO();
}

export function KanbanBoard({
  projectId,
  tasks,
}: {
  projectId: number;
  tasks: Task[];
}) {
  const [optimisticTasks, applyOptimistic] = useOptimistic(tasks, reducer);
  const [, startTransition] = useTransition();

  function move(task: Task, status: TaskStatus) {
    if (task.status === status) return;
    startTransition(async () => {
      applyOptimistic({ type: "move", id: task.id, status });
      const formData = new FormData();
      formData.set("taskId", String(task.id));
      formData.set("projectId", String(projectId));
      formData.set("status", status);
      await updateTaskStatus({ ok: true }, formData);
    });
  }

  function remove(task: Task) {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) {
      return;
    }
    startTransition(async () => {
      applyOptimistic({ type: "delete", id: task.id });
      const formData = new FormData();
      formData.set("taskId", String(task.id));
      formData.set("projectId", String(projectId));
      await deleteTask({ ok: true }, formData);
    });
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {COLUMNS.map((column, columnIndex) => {
        const columnTasks = optimisticTasks.filter(
          (task) => task.status === column.status,
        );

        return (
          <section
            key={column.status}
            className="flex flex-col rounded-xl bg-zinc-100 p-3 dark:bg-zinc-900/60"
          >
            <header className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                {column.title}
              </h2>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-zinc-600 shadow-sm dark:bg-zinc-800 dark:text-zinc-300">
                {columnTasks.length}
              </span>
            </header>

            <div className="flex flex-col gap-2">
              {columnTasks.length === 0 ? (
                <p className="rounded-lg border border-dashed border-zinc-300 px-3 py-6 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                  No tasks
                </p>
              ) : (
                columnTasks.map((task) => {
                  const overdue = isOverdue(task.due_date);
                  const canLeft = columnIndex > 0;
                  const canRight = columnIndex < COLUMNS.length - 1;

                  return (
                    <article
                      key={task.id}
                      className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 flex-1 text-sm font-medium text-zinc-900 dark:text-zinc-50">
                          {task.title}
                        </p>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            PRIORITY_STYLES[task.priority]
                          }`}
                        >
                          {task.priority}
                        </span>
                      </div>

                      {task.due_date ? (
                        <p
                          className={`text-xs ${
                            overdue
                              ? "font-semibold text-red-600 dark:text-red-400"
                              : "text-zinc-500 dark:text-zinc-400"
                          }`}
                        >
                          {overdue ? "Overdue · " : "Due "}
                          {task.due_date}
                        </p>
                      ) : null}

                      <div className="mt-1 flex items-center justify-between">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            aria-label="Move left"
                            disabled={!canLeft}
                            onClick={() =>
                              move(task, COLUMNS[columnIndex - 1].status)
                            }
                            className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                          >
                            &larr;
                          </button>
                          <button
                            type="button"
                            aria-label="Move right"
                            disabled={!canRight}
                            onClick={() =>
                              move(task, COLUMNS[columnIndex + 1].status)
                            }
                            className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                          >
                            &rarr;
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => remove(task)}
                          className="rounded-md px-2 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}