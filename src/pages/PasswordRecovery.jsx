import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabase/supabaseClient.js";

const inputClass = "w-full rounded-lg border border-[#cdd6ca] bg-white px-3 py-2";
const buttonClass =
  "w-full rounded-lg bg-[#153b32] px-4 py-3 font-semibold text-white disabled:opacity-60";

export default function PasswordRecovery({ mode, recoveryReady = false }) {
  const isReset = mode === "reset";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending || completed || (isReset && !recoveryReady)) return;

    setError("");
    if (isReset && password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    setPending(true);
    try {
      const result = isReset
        ? await supabase.auth.updateUser({ password })
        : await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: new URL("/reset-password", window.location.origin).href,
          });

      if (result.error) throw result.error;

      setPassword("");
      setConfirmation("");
      setCompleted(true);
    } catch {
      setError(
        isReset
          ? "We couldn't update the password. Try a different password or request a fresh reset link."
          : "We couldn't send a reset link right now. Please try again shortly.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f6f4ee] p-4 text-[#1c302b]">
      <section
        aria-labelledby="recovery-title"
        className="w-full max-w-md rounded-2xl border border-[#dedfd5] border-t-4 border-t-[#e8bf73] bg-[#fffdf7] p-6 shadow-lg"
      >
        <img src="/logo.png" alt="" width="40" height="40" className="mb-3" />
        <h1 id="recovery-title" className="mb-3 font-serif text-3xl">
          {isReset ? "Choose a new password" : "Forgot your password?"}
        </h1>

        {completed ? (
          <p role="status" className="mb-4">
            {isReset
              ? "Your password was updated."
              : "If an account exists for that email, you'll receive a password reset link."}
          </p>
        ) : isReset && !recoveryReady ? (
          <p className="mb-4">
            This reset link is unavailable or has expired. Request a new link to continue.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mb-4 grid gap-4">
            {isReset ? (
              <>
                <label className="grid gap-1">
                  New password
                  <input
                    className={inputClass}
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </label>
                <label className="grid gap-1">
                  Confirm new password
                  <input
                    className={inputClass}
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                  />
                </label>
              </>
            ) : (
              <label className="grid gap-1">
                Account email
                <input
                  className={inputClass}
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
            )}

            {error && <p role="alert" className="text-[#842e24]">{error}</p>}
            <button type="submit" className={buttonClass} disabled={pending}>
              {pending
                ? "Please wait…"
                : isReset
                  ? "Update password"
                  : "Send reset link"}
            </button>
          </form>
        )}

        {isReset && !recoveryReady && !completed && (
          <Link to="/forgot-password" className="mb-3 block underline">
            Request a new reset link
          </Link>
        )}
        <Link to={isReset && completed ? "/dashboard" : "/login"} className="underline">
          {isReset && completed ? "Continue to dashboard" : "Back to sign in"}
        </Link>
      </section>
    </main>
  );
}
