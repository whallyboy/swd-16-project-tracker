"use client";

import { useActionState } from "react";
import { deleteProject } from "@/app/actions";
import type { ActionState } from "@/lib/validation";

const initialState: ActionState = { ok: true };

export function DeleteProjectForm({ projectId }: { projectId: number }) {
  const [state, action, pending] = useActionState(deleteProject, initialState);
  const error = !state.ok
    ? state.errors.projectId?.[0] ?? state.errors.form?.[0]
    : undefined;

  return (
    <form action={action}>
      <input type="hidden" name="projectId" value={projectId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/10"
      >
        {pending ? "Deleting…" : "Delete project"}
      </button>
      {error ? (
        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </form>
  );
}