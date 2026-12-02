"use client";

import { useActionState } from "react";
import { createProject } from "@/app/actions";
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

export function NewProjectForm() {
  const [state, action, pending] = useActionState(createProject, initialState);
  const errors = state.ok ? {} : state.errors;

  return (
    <form
      action={action}
      className="mb-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        New project
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="project-name"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Name
          </label>
          <input
            id="project-name"
            name="name"
            type="text"
            required
            maxLength={120}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          />
          <FieldError errors={errors.name} />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="project-description"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Description
          </label>
          <textarea
            id="project-description"
            name="description"
            rows={2}
            maxLength={500}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          />
          <FieldError errors={errors.description} />
        </div>

        <div>
          <label
            htmlFor="project-color"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Colour
          </label>
          <input
            id="project-color"
            name="color"
            type="color"
            defaultValue="#6366f1"
            className="h-10 w-full cursor-pointer rounded-lg border border-zinc-300 bg-white px-1 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <FieldError errors={errors.color} />
        </div>

        <div>
          <label
            htmlFor="project-status"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Status
          </label>
          <select
            id="project-status"
            name="status"
            defaultValue="not_started"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          >
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          <FieldError errors={errors.status} />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={pending}
            className="h-10 w-full rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {pending ? "Creating…" : "Create project"}
          </button>
        </div>
      </div>
    </form>
  );
}