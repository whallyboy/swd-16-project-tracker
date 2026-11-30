"use client";

import { useActionState } from "react";
import { deleteAccount } from "@/app/actions";
import Link from "next/link";
import type { ActionState } from "@/lib/validation";

const initialState: ActionState = { ok: true };

export default function SettingsClient({
  user,
}: {
  user: { id: number; name?: string | null; email?: string | null; image?: string | null };
}) {
  const [state, action, pending] = useActionState(deleteAccount, initialState);
  const error = !state.ok ? state.errors.form?.[0] : undefined;

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 px-4 py-12 font-sans dark:bg-black">
      <main className="w-full max-w-2xl">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Settings
          </h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            Manage your account and profile.
          </p>
        </header>

        <section className="mb-8 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-6 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Profile
          </h2>
          <div className="flex items-center gap-4">
            {user.image && (
              <img
                src={user.image}
                alt={`${user.name ?? "User"}'s avatar`}
                className="h-20 w-20 rounded-full bg-zinc-200 dark:bg-zinc-800"
              />
            )}
            <div>
              <p className="text-xl font-medium text-zinc-900 dark:text-zinc-50">
                {user.name ?? "No name"}
              </p>
              <p className="text-zinc-600 dark:text-zinc-400">{user.email ?? "No email"}</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">User ID: {user.id}</p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-red-200 bg-red-50 p-6 shadow-sm dark:border-red-500/20 dark:bg-red-500/5">
          <h2 className="mb-4 text-lg font-semibold text-red-900 dark:text-red-300">
            Delete Account
          </h2>
          <p className="mb-4 text-sm text-red-700 dark:text-red-300">
            This action is irreversible. All your projects and tasks will be permanently deleted.
          </p>
          <form action={action} className="flex flex-col gap-4 max-w-md">
            <div>
              <label
                htmlFor="confirm-delete"
                className="block text-sm font-medium text-red-700 dark:text-red-300"
              >
                Type <kbd className="px-1.5 py-0.5 bg-red-100 dark:bg-red-900 rounded">DELETE</kbd> to confirm
              </label>
              <input
                id="confirm-delete"
                name="confirm"
                type="text"
                required
                autoComplete="off"
                className="mt-1 w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-500 dark:border-red-500/40 dark:bg-zinc-950 dark:text-zinc-50"
              />
            </div>
            {error && (
              <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={pending}
              className="w-fit rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600"
            >
              {pending ? "Deleting…" : "Delete my account"}
            </button>
          </form>
        </section>

        <div className="mt-6">
          <Link
            href="/"
            className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            &larr; Back to projects
          </Link>
        </div>
      </main>
    </div>
  );
}