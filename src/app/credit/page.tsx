"use client";

import Link from "next/link";
import { useState } from "react";
import { todayLocalISO } from "@/lib/date";
import ConfirmModal from "@/components/ConfirmModal";

export default function CreditPage() {
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState("Salary");
  const [date, setDate] = useState(todayLocalISO());
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setMessage({ type: "error", text: "Enter a valid positive amount." });
      return;
    }

    setConfirmOpen(true);
  }

  async function doSave() {
    const amt = Number(amount);
    setBusy(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "credit",
          amount: amt,
          source,
          date,
        }),
      });
      if (res.ok) {
        setConfirmOpen(false);
        setMessage({ type: "success", text: "✓ Credit saved successfully" });
        setAmount("");
        setDate(todayLocalISO());
      } else {
        const data = await res.json().catch(() => ({}));
        setConfirmOpen(false);
        setMessage({ type: "error", text: data.error || "Could not save." });
      }
    } catch {
      setConfirmOpen(false);
      setMessage({ type: "error", text: "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <div className="topbar">
        <Link href="/" className="back-link">
          ← Home
        </Link>
        <h2 style={{ margin: 0 }}>Credit</h2>
      </div>

      {message && <div className={`message ${message.type}`}>{message.text}</div>}

      <form onSubmit={onSubmit} className="card">
        <div className="field">
          <label htmlFor="amount">Amount</label>
          <input
            id="amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="field">
          <label htmlFor="source">Source</label>
          <select
            id="source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          >
            <option value="Salary">Salary</option>
            <option value="Loan">Loan</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-credit" disabled={busy}>
          {busy ? "Saving..." : "Save"}
        </button>
      </form>

      <ConfirmModal
        open={confirmOpen}
        message="Are you sure you want to save?"
        busy={busy}
        onConfirm={doSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </main>
  );
}
