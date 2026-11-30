import Link from "next/link";
import { auth, signOut } from "@/auth";

async function handleSignOut() {
  "use server";
  await signOut({ redirectTo: "/" });
}

export async function UserMenu() {
  const session = await auth();

  if (!session?.user) {
    return (
      <Link
        href="/api/auth/signin/github?callbackUrl=/"
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        Sign in with GitHub
      </Link>
    );
  }

  const user = session.user;

  return (
    <div className="flex items-center gap-3">
      {user.image && (
        <img
          src={user.image}
          alt=""
          className="h-8 w-8 rounded-full bg-zinc-200 dark:bg-zinc-800"
        />
      )}
      <span className="hidden sm:block text-sm font-medium text-zinc-900 dark:text-zinc-50">
        {user.name ?? "User"}
      </span>
      <form action={handleSignOut} className="inline">
        <button
          type="submit"
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}