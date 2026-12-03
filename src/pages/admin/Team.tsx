import { useCallback, useEffect, useState, type FormEvent } from "react";
import { admin } from "../../lib/api";

interface AdminAccount {
  userId: string;
  email: string;
  createdAt: string;
}

export function Team() {
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [currentEmail, setCurrentEmail] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [rows, me] = await Promise.all([
      admin<AdminAccount[]>("/admins"),
      admin<{ email: string }>("/me"),
    ]);
    setAccounts(rows);
    setCurrentEmail(me.email.toLowerCase());
  }, []);

  useEffect(() => {
    load().catch((e) => setError(e instanceof Error ? e.message : "Could not load administrators."));
  }, [load]);

  async function invite(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await admin<AdminAccount>("/admins/invite", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setEmail("");
      setNotice("Invitation sent. The new administrator can accept it from their email.");
      try {
        await load();
      } catch {
        setError("The invitation was sent, but the administrator list could not be refreshed.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send invitation.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(account: AdminAccount) {
    if (!window.confirm(`Remove administrator access for ${account.email}?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await admin(`/admins/${encodeURIComponent(account.userId)}`, { method: "DELETE" });
      setAccounts((rows) => rows.filter((row) => row.userId !== account.userId));
      setNotice(`Administrator access removed for ${account.email}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove administrator.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl animate-rise">
      <p className="eyebrow text-signal-deep">Access management</p>
      <h1 className="display mt-1 text-3xl font-black sm:text-4xl">Administrators</h1>
      <p className="mt-2 max-w-2xl text-muted">Invite staff through Netlify Identity or remove their administrator access.</p>

      {error && <p className="mt-6 rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}
      {notice && <p className="mt-6 rounded-md border border-ok/30 bg-ok/10 px-4 py-3 text-sm text-ok" role="status">{notice}</p>}

      <form onSubmit={invite} className="mt-8 rounded-xl border border-line bg-white/60 p-5 sm:p-6">
        <h2 className="display text-xl font-extrabold">Invite an administrator</h2>
        <p className="mt-1 text-sm text-muted">They’ll receive an Identity invitation at this address.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <label className="min-w-[220px] flex-1">
            <span className="sr-only">Administrator email address</span>
            <input
              type="email"
              required
              className="field"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={busy}>Send invitation</button>
        </div>
      </form>

      <section className="mt-8 overflow-hidden rounded-xl border border-line bg-white/60">
        <div className="border-b border-line px-5 py-4">
          <h2 className="display text-xl font-extrabold">Current administrators</h2>
        </div>
        {accounts.length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted">No administrator accounts were returned.</p>
        ) : (
          <ul className="divide-y divide-line">
            {accounts.map((account) => {
              const isCurrent = account.email.toLowerCase() === currentEmail;
              return (
                <li key={account.userId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="font-medium text-ink">{account.email}{isCurrent && <span className="ml-2 text-xs text-muted">(you)</span>}</p>
                    <p className="mt-0.5 text-xs text-muted">Added {new Date(account.createdAt).toLocaleDateString()}</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger py-2"
                    disabled={busy || isCurrent || accounts.length <= 1}
                    onClick={() => revoke(account)}
                    title={isCurrent ? "You cannot remove your own access." : accounts.length <= 1 ? "The last administrator cannot be removed." : undefined}
                  >
                    Remove access
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
