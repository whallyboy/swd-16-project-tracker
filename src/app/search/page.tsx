import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { globalSearch } from "@/lib/queries";
import { SearchClient } from "./search-client";
import type { GlobalSearchResults } from "@/lib/queries";

export const metadata = {
  title: "Search - Project Tracker",
};

function SearchFallback() {
  return (
    <div className="flex flex-1 justify-center bg-zinc-50 px-4 py-12 font-sans dark:bg-black">
      <main className="w-full max-w-3xl">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Search</h1>
        </header>
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 animate-pulse">
          <div className="h-10 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800 mb-4" />
          <div className="space-y-3">
            <div className="h-20 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-20 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-20 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
        </div>
      </main>
    </div>
  );
}

async function SearchPageContent({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  let initialResults: GlobalSearchResults | undefined;

  if (query) {
    initialResults = await globalSearch((await requireUser()).id, query);
  }

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 px-4 py-12 font-sans dark:bg-black">
      <main className="w-full max-w-3xl">
        <header className="mb-8">
          <Link
            href="/"
            className="mb-4 inline-block text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            &larr; Back to projects
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Search
          </h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            Search across all your projects and tasks.
          </p>
        </header>

        <Suspense fallback={<SearchFallback />}>
          <SearchClient query={query} results={initialResults} />
        </Suspense>
      </main>
    </div>
  );
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireUser();
  return <SearchPageContent searchParams={searchParams} />;
}