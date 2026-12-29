"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) return router.refresh();
      setError((await res.json()).error);
    } catch {
      setError("Couldn't connect. Check your internet and try again.");
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-mint px-5">
      <form onSubmit={signIn} className="w-full max-w-sm space-y-4 rounded-[2rem] bg-white p-6">
        <h1 className="text-3xl">Organizer sign in</h1>
        <div>
          <label htmlFor="password" className="mb-1.5 block font-bold">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="field"
            aria-invalid={!!error}
            aria-describedby="login-error"
          />
          <p id="login-error" role="alert" className="mt-1.5 font-semibold text-clay empty:hidden">
            {error}
          </p>
        </div>
        <button disabled={busy} className="btn-main w-full">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
