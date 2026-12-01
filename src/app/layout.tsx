import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { UserMenu } from "@/app/components/UserMenu";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

function UserMenuFallback() {
  return (
    <div className="flex items-center gap-3">
      <div className="h-8 w-8 rounded-full bg-zinc-200 animate-pulse dark:bg-zinc-800" />
      <div className="h-4 w-20 bg-zinc-200 animate-pulse rounded dark:bg-zinc-800" />
    </div>
  );
}

export const metadata: Metadata = {
  title: "Project Tracker",
  description: "Track progress across all your projects.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-4 focus:bg-white focus:text-zinc-900 dark:focus:bg-zinc-950 dark:focus:text-zinc-50"
        >
          Skip to main content
        </a>
        <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10 dark:border-zinc-800 dark:bg-zinc-950/80">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
              <svg
                className="h-7 w-7 text-indigo-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 002-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                />
              </svg>
              Project Tracker
            </Link>
            <nav className="flex items-center gap-4" aria-label="Main navigation">
              <Link
                href="/search"
                className="hidden sm:inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Search
              </Link>
              <Suspense fallback={<UserMenuFallback />}>
                <UserMenu />
              </Suspense>
            </nav>
          </div>
        </header>
        <main id="main-content" className="flex-1" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}