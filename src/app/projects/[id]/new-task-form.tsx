"use client";

import { useActionState } from "react";
import { createTask } from "@/app/actions";
import type { ActionState } from "@/lib/validation";

const initialState: ActionState = { ok: true };

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors || errors.length === 0) return null;
  return (
    <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
      {errors[0]}
    </p>
  );
}

export function NewTaskForm({ projectId }: { projectId: number }) {
  const [state, action, pending] = useActionState(createTask, initialState);
  const errors = state.ok ? {} : state.errors;

  return (
    <form
      action={action}
      className="mb-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        New task
      </h2>
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="task-title"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Title
          </label>
          <input
            id="task-title"
            name="title"
            type="text"
            required
            maxLength={200}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          />
          <FieldError errors={errors.title} />
        </div>

        <div>
          <label
            htmlFor="task-status"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Status
          </label>
          <select
            id="task-status"
            name="status"
            defaultValue="todo"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          >
            <option value="todo">To do</option>
            <option value="doing">Doing</option>
            <option value="done">Done</option>
          </select>
          <FieldError errors={errors.status} />
        </div>

        <div>
          <label
            htmlFor="task-priority"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Priority
          </label>
          <select
            id="task-priority"
            name="priority"
            defaultValue="medium"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <FieldError errors={errors.priority} />
        </div>

        <div>
          <label
            htmlFor="task-due"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Due date
          </label>
          <input
            id="task-due"
            name="due_date"
            type="date"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          />
          <FieldError errors={errors.due_date} />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={pending}
            className="h-10 w-full rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {pending ? "Adding…" : "Add task"}
          </button>
        </div>
      </div>
    </form>
  );
}