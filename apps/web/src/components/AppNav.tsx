"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AppNav() {
  const pathname = usePathname();

  return (
    <header className="shell-header">
      <div className="container shell-inner">
        <Link href="/" className="brand-mark">
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="1.5"
              y="1.5"
              width="15"
              height="15"
              rx="3"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M5.5 9H12.5M9 5.5V12.5"
              stroke="var(--color-accent)"
              strokeWidth="1.75"
              strokeLinecap="square"
            />
          </svg>
          <span>LLM Gateway</span>
        </Link>

        <nav className="shell-nav" aria-label="Primary">
          <Link
            href="/"
            className="nav-link"
            aria-current={pathname === "/" ? "page" : undefined}
          >
            Analytics
          </Link>
          <Link
            href="/keys"
            className="nav-link"
            aria-current={pathname === "/keys" ? "page" : undefined}
          >
            API Keys
          </Link>
          <Link
            href="/playground"
            className="nav-link"
            aria-current={pathname === "/playground" ? "page" : undefined}
          >
            Playground
          </Link>
          <Link
            href="/evals"
            className="nav-link"
            aria-current={pathname === "/evals" ? "page" : undefined}
          >
            Eval Studio
          </Link>
        </nav>
      </div>
    </header>
  );
}
