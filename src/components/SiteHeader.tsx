import { Link, NavLink } from "react-router-dom";
import { Logo } from "./Logo";

export function SiteHeader({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const link = `text-sm font-medium transition ${tone === "dark" ? "text-ink-3 hover:text-ink" : "text-paper/75 hover:text-paper"}`;
  return (
    <header className="relative z-20">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo tone={tone} />
        <nav className="flex items-center gap-6">
          <a href="/#how" className={`${link} hidden sm:inline`}>How it works</a>
          <a href="/#network" className={`${link} hidden sm:inline`}>Network</a>
          <NavLink to="/track" className={link}>Track</NavLink>
          <Link
            to="/admin"
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              tone === "dark" ? "border-ink/20 text-ink hover:border-ink" : "border-paper/30 text-paper hover:border-paper"
            }`}
          >
            Staff sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
