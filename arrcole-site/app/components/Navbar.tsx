"use client";

import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

export function Navbar() {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-center justify-between px-6 py-3">
        <Link className="logo" href="/">
          <span>arrcole</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href="/arr_cade"
            className="font-mono text-sm text-neutral-600 transition hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
          >
            arr_cade
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </div>
  );
}
