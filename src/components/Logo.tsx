import { Link } from "react-router-dom";

export function Mark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="currentColor" />
      <path d="M7 21 L13 11 L19 21 L25 11" fill="none" stroke="#E8913F" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ to = "/", tone = "dark" }: { to?: string; tone?: "dark" | "light" }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5" aria-label="Wayline Express home">
      <Mark className={`h-8 w-8 transition-transform group-hover:-rotate-6 ${tone === "dark" ? "text-ink" : "text-paper/10"}`} />
      <span className={`display text-[17px] font-extrabold leading-none ${tone === "dark" ? "text-ink" : "text-paper"}`}>
        Wayline<span className="text-signal">.</span>
        <span className={`ml-1.5 align-middle eyebrow ${tone === "dark" ? "text-muted" : "text-paper/60"}`}>Express</span>
      </span>
    </Link>
  );
}
