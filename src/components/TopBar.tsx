"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/ads", label: "Write ads" },
  { href: "/messages", label: "Write messages" },
  { href: "/test", label: "Test an ad" },
  { href: "/about", label: "About" },
];

export default function TopBar() {
  const path = usePathname();
  return (
    <header className="top">
      <div className="in">
        <Link className="logo" href="/" aria-label="Fastcut home">
          <svg viewBox="0 0 36 32" aria-hidden>
            <rect x="1" y="13" width="34" height="18" rx="4" fill="#fff" />
            <path d="M5 19 H31" stroke="#121212" strokeWidth="1.4" />
            <g className="arm">
              <rect x="1" y="5" width="34" height="8" rx="2.5" fill="#fff" />
              <path d="M11 5 l5 8 M19 5 l5 8 M27 5 l5 8" stroke="#121212" strokeWidth="3" />
              <circle cx="5" cy="4.5" r="3.4" fill="#3aa66b" /><circle cx="5.6" cy="4.3" r="1.4" fill="#121212" />
            </g>
          </svg>
          <span><span className="wm">fastcut</span><span className="by">by Sooraj Ram</span></span>
        </Link>
        <nav className="nav">
          {NAV.map((n) => <Link key={n.href} href={n.href} className={path.startsWith(n.href) ? "on" : ""}>{n.label}</Link>)}
        </nav>
        <div className="sp" />
        <Link className="start" href="/ads">Start a take</Link>
      </div>
    </header>
  );
}
