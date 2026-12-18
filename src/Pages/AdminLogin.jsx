// src/Pages/AdminLogin.jsx
import { useState } from "react";
import { login } from "../services/authService";
import logo from "../assets/Pj Soft.png";

export default function AdminLogin({ notice = "", onLogin }) {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const session = await login({ userId: userId.trim(), password, role: "ADMIN" });
      setPassword("");
      onLogin(session);
    } catch (loginError) {
      setPassword("");
      if (loginError.status === 429) {
        const minutes = Math.max(1, Math.ceil((loginError.retryAfterSeconds || 60) / 60));
        setError(`Too many unsuccessful attempts. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`);
      } else if (!loginError.status && /network|timeout/i.test(loginError.message || "")) {
        setError("Could not reach the server. Check your connection and try again.");
      } else {
        setError(loginError.message || "Sign-in failed.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#eef2ef] px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-8 space-y-5"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <img src={logo} alt="PJSoftTech logo" className="h-14 w-auto" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">Administrator sign-in</h1>
            <p className="text-sm text-slate-500">Sign in to manage members, shares, savings and loans.</p>
          </div>
        </div>

        {notice && !error && (
          <div role="status" className="rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm px-3 py-2">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
            {error}
          </div>
        )}

        <label className="block text-sm font-semibold text-slate-700">
          Login ID
          <input
            type="text"
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            autoComplete="username"
            required
            maxLength={100}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            maxLength={72}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-sm py-2.5 transition-colors"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}