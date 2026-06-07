"use client";

import Link from "next/link";
import { useState } from "react";
import { todayLocalISO } from "@/lib/date";
import { DEBIT_CATEGORIES } from "@/config/categories";
import BigSelect from "@/components/BigSelect";
import ConfirmModal from "@/components/ConfirmModal";

export default function DebitPage() {
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CC");
  const [category, setCategory] = useState("");
  const [reason, setReason] = useState("");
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

    if (!category) {
      setMessage({ type: "error", text: "Please select a reason." });
      return;
    }

    // Show the in-app confirmation modal before saving.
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
          type: "debit",
          amount: amt,
          paymentMethod,
          category,
          reason,
          date,
        }),
      });
      if (res.ok) {
        setConfirmOpen(false);
        setMessage({ type: "success", text: "✓ Debit saved successfully" });
        setAmount("");
        setCategory("");
        setReason("");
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
        <h2 style={{ margin: 0 }}>Debit</h2>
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
          <label htmlFor="method">Payment Method</label>
          <select
            id="method"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
          >
            <option value="CC">CC</option>
            <option value="CASH">CASH</option>
            <option value="UPI">UPI</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="category">Reason</label>
          <BigSelect
            id="category"
            value={category}
            onChange={setCategory}
            options={DEBIT_CATEGORIES}
            placeholder="— Select reason —"
          />
        </div>

        <div className="field">
          <label htmlFor="reason">Notes (optional)</label>
          <textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Any extra details?"
          />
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

        <button type="submit" className="btn btn-debit" disabled={busy}>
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
