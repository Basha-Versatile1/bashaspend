"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!/^\d{10}$/.test(username)) {
      setError("Username must be a 10-digit number.");
      return;
    }
    if (!/^\d{4}$/.test(password)) {
      setError("Password must be a 4-digit number.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        router.replace("/");
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Invalid username or password");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>TrackSpends</h1>
      <p className="muted">Please log in to continue.</p>

      {error && <div className="message error">{error}</div>}

      <form onSubmit={onSubmit} className="card">
        <div className="field">
          <label htmlFor="username">Username (10 digits)</label>
          <input
            id="username"
            inputMode="numeric"
            pattern="\d*"
            maxLength={10}
            autoComplete="username"
            value={username}
            onChange={(e) =>
              setUsername(e.target.value.replace(/\D/g, "").slice(0, 10))
            }
            placeholder="10-digit number"
          />
        </div>

        <div className="field">
          <label htmlFor="password">Password (4 digits)</label>
          <input
            id="password"
            type="password"
            inputMode="numeric"
            pattern="\d*"
            maxLength={4}
            autoComplete="current-password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            placeholder="4-digit number"
          />
        </div>

        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Logging in..." : "Log in"}
        </button>
      </form>
    </main>
  );
}
