import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AuthError,
  MissingIdentityError,
  acceptInvite,
  getUser,
  login,
  requestPasswordRecovery,
  signup,
  updateUser,
} from "@netlify/identity";
import { Logo } from "../../components/Logo";

type Mode = "signin" | "setup" | "forgot" | "reset" | "invite";

function explain(err: unknown): string {
  if (err instanceof MissingIdentityError) return "Admin sign-in isn’t available in this environment yet. Deploy the site to enable it.";
  if (err instanceof AuthError) {
    if (err.status === 401) return "Invalid email or password.";
    if (err.status === 403) return "New accounts are closed. Ask an existing administrator for an invite.";
    if (err.status === 422) return "Check the email address, and use a password of at least 8 characters.";
    if (err.status === 429) return "Too many attempts. Check your inbox for an earlier email or try again in a few minutes.";
    if (/confirm/i.test(err.message)) return "Confirm your email address first — check your inbox for the confirmation link.";
    return err.message;
  }
  return "Something went wrong. Please try again.";
}

export function AdminLogin() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const inviteToken = params.get("invite");
  const [mode, setMode] = useState<Mode>(inviteToken ? "invite" : params.get("reset") ? "reset" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("callback") === "failed" ? "That link has expired or was already used." : "");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (mode === "signin") getUser().then((u) => u && navigate("/admin", { replace: true })).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "signin") {
        await login(email, password);
        navigate("/admin", { replace: true });
      } else if (mode === "setup") {
        const user = await signup(email, password, { full_name: name });
        if (user.confirmedAt) navigate("/admin", { replace: true });
        else {
          setNotice("Account created. Open the confirmation email we just sent, then come back and sign in.");
          setMode("signin");
        }
      } else if (mode === "forgot") {
        await requestPasswordRecovery(email);
        setNotice("If that address has an account, a reset link is on its way.");
        setMode("signin");
      } else if (mode === "reset") {
        await updateUser({ password });
        navigate("/admin", { replace: true });
      } else if (mode === "invite" && inviteToken) {
        await acceptInvite(inviteToken, password);
        navigate("/admin", { replace: true });
      }
    } catch (err) {
      setError(explain(err));
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Mode, [string, string, string]> = {
    signin: ["Staff sign in", "Sign in to issue tracking numbers and update parcel locations.", "Sign in"],
    setup: ["Create the admin account", "First time here? The first account to sign in becomes the console owner.", "Create account"],
    forgot: ["Reset your password", "Enter your account email and we’ll send you a reset link.", "Send reset link"],
    reset: ["Choose a new password", "You’re verified. Set a new password to continue.", "Save password"],
    invite: ["Accept your invite", "Set a password to activate your admin account.", "Activate account"],
  };
  const [title, sub, cta] = titles[mode];
  const needsEmail = mode === "signin" || mode === "setup" || mode === "forgot";
  const needsPassword = mode !== "forgot";

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-ink lg:block">
        <img
          src="/.netlify/images?url=/img/depot.png&w=1100&fm=webp&q=75"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-ink/30" />
        <div className="relative flex h-full flex-col justify-between p-10 text-paper">
          <Logo tone="light" />
          <div>
            <p className="eyebrow text-signal">Operations console</p>
            <p className="display mt-4 max-w-md text-4xl font-black leading-[1.02]">Issue the number. Set the route. Watch it move.</p>
            <p className="mt-4 max-w-sm text-paper/65">Each parcel advances to its next checkpoint every 24 hours — or wherever you pin it.</p>
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-14 sm:px-10">
        <div className="w-full max-w-md animate-rise">
          <div className="mb-10 lg:hidden"><Logo /></div>
          <p className="eyebrow text-signal-deep">Wayline admin</p>
          <h1 className="display mt-2 text-3xl font-black">{title}</h1>
          <p className="mt-2 text-muted">{sub}</p>

          {notice && <p className="mt-6 rounded-md border border-ok/30 bg-ok/10 px-4 py-3 text-sm text-ok" role="status">{notice}</p>}
          {error && <p className="mt-6 rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

          <form onSubmit={submit} className="mt-8 space-y-5">
            {mode === "setup" && (
              <div>
                <label className="label" htmlFor="name">Full name</label>
                <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
            )}
            {needsEmail && (
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </div>
            )}
            {needsPassword && (
              <div>
                <div className="flex items-baseline justify-between">
                  <label className="label" htmlFor="password">{mode === "signin" ? "Password" : "New password"}</label>
                  {mode === "signin" && (
                    <button type="button" onClick={() => setMode("forgot")} className="text-xs font-medium text-ink-3 underline-offset-2 hover:underline">
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={mode === "signin" ? undefined : 8}
                  className="field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                />
              </div>
            )}
            <button type="submit" disabled={busy} className="btn btn-primary w-full py-3">
              {busy ? "Please wait…" : cta}
            </button>
          </form>

          <div className="mt-8 border-t border-line pt-6 text-sm text-muted">
            {mode === "signin" ? (
              <p>
                Setting up the console for the first time?{" "}
                <button type="button" onClick={() => { setMode("setup"); setError(""); }} className="font-semibold text-ink underline-offset-2 hover:underline">
                  Create the admin account
                </button>
              </p>
            ) : (
              <button type="button" onClick={() => { setMode("signin"); setError(""); }} className="font-semibold text-ink underline-offset-2 hover:underline">
                ← Back to sign in
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
