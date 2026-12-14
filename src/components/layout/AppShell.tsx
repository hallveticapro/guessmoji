import Link from "next/link";
import type { ReactNode } from "react";
import { Navigation } from "./Navigation";
import { InfoModal } from "./InfoModal";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header" data-print-hidden="true">
        <div className="header-inner">
          <Link className="brand" href="/" prefetch={false} aria-label="Guessmoji home">
            <svg viewBox="0 0 62 58" width="53" height="50" fill="none" aria-hidden="true">
              <circle cx="26.5" cy="29" r="24" fill="#f4a925"/>
              <circle cx="26.5" cy="27" r="24" fill="#ffcf39"/>
              <path d="M9 20Q14 9 25 9" opacity=".52" stroke="#fff4b4" strokeWidth="3.8" strokeLinecap="round"/>
              <ellipse cx="17.5" cy="25" rx="3.2" ry="4.5" fill="currentColor"/>
              <circle cx="16.6" cy="23.4" r="1" fill="#fff"/>
              <path d="M29.5 24.5q4-5.6 8.4-.8M20 34q8 7 17-3" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"/>
              <path d="M15.4 46c-2-3-4-7-1-8.6 2.5-1.2 4.8.7 6.8 5.1l13-4c4.6-1.3 6 3.7 2 5.2l-6 2q2.5 6-6 8c-6.2 1.5-11-2.9-8.8-7.7Z" fill="#ffcf39" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round"/>
              <path d="M35 15a13 13 0 1 1 8 11L34 28l2.5-7A13 13 0 0 1 35 15Z" fill="#207deb" stroke="#fffefa" strokeWidth="2.5" strokeLinejoin="round"/>
              <path d="M44 12c1-5.5 9-5 8-.4-.4 2.4-4.2 2.6-4.2 5.3m0 3.7v.2" stroke="white" strokeWidth="3.2" strokeLinecap="round"/>
            </svg>
            <span>Guessmoji</span>
          </Link>
          <Navigation />
          <InfoModal />
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
    </div>
  );
}
