import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { getUser, logout } from "@netlify/identity";
import { Logo } from "../../components/Logo";
import { ApiError, admin } from "../../lib/api";

type Gate = { kind: "checking" } | { kind: "ok"; email: string } | { kind: "denied"; message: string };

export function AdminLayout() {
  const navigate = useNavigate();
  const [gate, setGate] = useState<Gate>({ kind: "checking" });

  useEffect(() => {
    let alive = true;
    (async () => {
      const user = await getUser().catch(() => null);
      if (!user) return navigate("/admin/login", { replace: true });
      try {
        const me = await admin<{ email: string }>("/me");
        if (alive) setGate({ kind: "ok", email: me.email });
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return navigate("/admin/login", { replace: true });
        if (alive) setGate({ kind: "denied", message: e instanceof Error ? e.message : "Access denied." });
      }
    })();
    return () => {
      alive = false;
    };
  }, [navigate]);

  async function signOut() {
    await logout().catch(() => {});
    navigate("/admin/login", { replace: true });
  }

  if (gate.kind === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="h-2 w-2 animate-ping rounded-full bg-signal" /> Opening the operations console…
        </div>
      </div>
    );
  }

  if (gate.kind === "denied") {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <Logo />
        <h1 className="display mt-10 text-3xl font-black">No admin access</h1>
        <p className="mt-3 text-muted">{gate.message} Ask the console owner to grant your account the admin role.</p>
        <div className="mt-8 flex gap-3">
          <button onClick={signOut} className="btn btn-primary">Sign out</button>
          <Link to="/" className="btn btn-ghost">Public site</Link>
        </div>
      </div>
    );
  }

  const tab = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-1.5 text-sm font-medium transition ${isActive ? "bg-paper/10 text-paper" : "text-paper/65 hover:text-paper"}`;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-ink text-paper shadow-[0_1px_0_rgb(255_255_255/0.06)] print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-6">
            <Logo to="/admin" tone="light" />
            <nav className="flex items-center gap-1">
              <NavLink to="/admin" end className={tab}>Shipments</NavLink>
              <NavLink to="/admin/new" className={tab}>New shipment</NavLink>
              <NavLink to="/admin/team" className={tab}>Team</NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <a href="/" target="_blank" rel="noreferrer" className="hidden text-paper/60 hover:text-paper sm:inline">Public site ↗</a>
            <span className="hidden max-w-[200px] truncate text-paper/60 md:inline">{gate.email}</span>
            <button onClick={signOut} className="rounded-md border border-paper/20 px-3 py-1.5 text-xs font-semibold hover:border-paper/60">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-8 print:max-w-none print:p-0">
        <Outlet />
      </main>
    </div>
  );
}
