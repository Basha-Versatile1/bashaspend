"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  currentPeriod,
  periodLabel,
  shiftPeriod,
} from "@/lib/date";
import ConfirmModal from "@/components/ConfirmModal";

type Commitment = {
  id: string;
  name: string;
  amount: number;
  paid: boolean;
};

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export default function CommitmentsPage() {
  const [period, setPeriod] = useState(currentPeriod());
  const [commitments, setCommitments] = useState<Commitment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Inline amount editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  // Confirmation modal
  const [pending, setPending] = useState<{
    message: string;
    run: () => Promise<void>;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  async function runPending() {
    if (!pending) return;
    setBusy(true);
    try {
      await pending.run();
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  const load = useCallback(async (p: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/commitments?period=${p}`);
      if (res.ok) {
        const data = await res.json();
        setCommitments(data.commitments);
        setTotal(data.total);
      } else {
        setError("Could not load commitments.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(period);
  }, [period, load]);

  function changeMonth(delta: number) {
    setEditingId(null);
    setMessage("");
    setPeriod((p) => shiftPeriod(p, delta));
  }

  function askToggle(c: Commitment) {
    const nextPaid = !c.paid;
    setPending({
      message: "Are you sure you want to save?",
      run: () => performToggle(c, nextPaid),
    });
  }

  async function performToggle(c: Commitment, nextPaid: boolean) {
    setCommitments((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, paid: nextPaid } : x))
    );
    setMessage("");

    try {
      const res = await fetch(`/api/commitments/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ period, paid: nextPaid }),
      });
      if (res.ok) {
        setMessage("Saved");
      } else {
        revert(c);
        setError("Could not save. Please try again.");
      }
    } catch {
      revert(c);
      setError("Something went wrong.");
    }
  }

  function revert(c: Commitment) {
    setCommitments((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, paid: c.paid } : x))
    );
  }

  function startEdit(c: Commitment) {
    setEditingId(c.id);
    setEditValue(String(c.amount));
    setMessage("");
    setError("");
  }

  function askSaveAmount(c: Commitment) {
    const amt = Number(editValue);
    if (!Number.isFinite(amt) || amt < 0) {
      setError("Enter a valid amount.");
      return;
    }
    setPending({
      message: "Are you sure you want to save?",
      run: () => performSaveAmount(c, amt),
    });
  }

  async function performSaveAmount(c: Commitment, amt: number) {
    try {
      const res = await fetch(`/api/commitments/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amt }),
      });
      if (res.ok) {
        setEditingId(null);
        setMessage("Saved");
        // amount applies to all months — refresh totals/list
        load(period);
      } else {
        setError("Could not save amount.");
      }
    } catch {
      setError("Something went wrong.");
    }
  }

  return (
    <main>
      <div className="topbar">
        <Link href="/" className="back-link">
          ← Home
        </Link>
        <h2 style={{ margin: 0 }}>Commitments</h2>
      </div>

      {/* Month selector */}
      <div className="card month-selector">
        <button className="month-arrow" onClick={() => changeMonth(-1)} aria-label="Previous month">
          ◀
        </button>
        <span className="month-label">{periodLabel(period)}</span>
        <button className="month-arrow" onClick={() => changeMonth(1)} aria-label="Next month">
          ▶
        </button>
      </div>

      {message && <div className="message success">{message}</div>}
      {error && <div className="message error">{error}</div>}

      <div className="card">
        {loading && <p className="muted">Loading...</p>}
        {!loading && commitments.length === 0 && (
          <p className="muted">No commitments yet.</p>
        )}

        {!loading &&
          commitments.map((c) => (
            <div className="commit-row" key={c.id}>
              <div className="commit-info">
                <div className="commit-name">{c.name}</div>
                {editingId === c.id ? (
                  <div className="amount-edit">
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="1"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                    />
                    <button className="mini-btn" onClick={() => askSaveAmount(c)}>
                      Save
                    </button>
                    <button
                      className="mini-btn mini-btn-secondary"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="commit-amount-row">
                    <span className="commit-amount">{inr(c.amount)}</span>
                    <button className="edit-link" onClick={() => startEdit(c)}>
                      Edit
                    </button>
                  </div>
                )}
              </div>
              <input
                type="checkbox"
                checked={c.paid}
                onChange={() => askToggle(c)}
                aria-label={`Mark ${c.name} as ${c.paid ? "unpaid" : "paid"}`}
              />
            </div>
          ))}
      </div>

      {!loading && commitments.length > 0 && (
        <div className="card total-card">
          <span className="label">Total</span>
          <span className="total-amount">{inr(total)}</span>
        </div>
      )}

      <ConfirmModal
        open={!!pending}
        message={pending?.message || ""}
        busy={busy}
        onConfirm={runPending}
        onCancel={() => setPending(null)}
      />
    </main>
  );
}
