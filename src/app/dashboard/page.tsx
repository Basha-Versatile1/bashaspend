"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MONTH_NAMES, formatShortDate } from "@/lib/date";
import EditTransactionModal, {
  EditTxn,
} from "@/components/EditTransactionModal";

type Txn = EditTxn;

type MonthOption = { value: string; year: number; month: number; label: string };

function lastTwelveMonths(): MonthOption[] {
  const now = new Date();
  const out: MonthOption[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    out.push({
      value: `${year}-${String(month).padStart(2, "0")}`,
      year,
      month,
      label: `${MONTH_NAMES[d.getMonth()]} ${year}`,
    });
  }
  return out;
}

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export default function DashboardPage() {
  const months = lastTwelveMonths();
  const [selected, setSelected] = useState(months[0].value);
  const [items, setItems] = useState<Txn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overall, setOverall] = useState<number | null>(null);
  const [editing, setEditing] = useState<Txn | null>(null);

  const load = useCallback(async (value: string) => {
    const [year, month] = value.split("-").map(Number);
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/transactions?year=${year}&month=${month}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items);
      } else {
        setError("Could not load transactions.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOverall = useCallback(async () => {
    try {
      const res = await fetch("/api/summary/all");
      if (res.ok) {
        const data = await res.json();
        setOverall(data.balance);
      }
    } catch {
      /* ignore — overall balance is best-effort */
    }
  }, []);

  useEffect(() => {
    load(selected);
  }, [selected, load]);

  useEffect(() => {
    loadOverall();
  }, [loadOverall]);

  function refresh() {
    setEditing(null);
    load(selected);
    loadOverall();
  }

  const earned = items
    .filter((t) => t.type === "credit")
    .reduce((s, t) => s + t.amount, 0);
  const spent = items
    .filter((t) => t.type === "debit")
    .reduce((s, t) => s + t.amount, 0);
  const balance = earned - spent;

  function describe(t: Txn): string {
    if (t.type === "credit") return t.source || "Credit";
    return t.category || "Debit";
  }

  return (
    <main>
      <div className="topbar">
        <Link href="/" className="back-link">
          ← Home
        </Link>
        <h2 style={{ margin: 0 }}>Dashboard</h2>
      </div>

      {/* All-time balance */}
      {overall !== null && (
        <div className="card total-card">
          <span className="label">Overall balance (all months)</span>
          <span
            className="total-amount"
            style={{ color: overall >= 0 ? "var(--credit)" : "var(--debit)" }}
          >
            {inr(overall)}
          </span>
        </div>
      )}

      {/* Month dropdown */}
      <div className="card">
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="month">Month</label>
          <select
            id="month"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {months.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Balance summary */}
      <div className="card">
        <p className="summary-line" style={{ margin: "4px 0" }}>
          <span className="label">Earned:</span>{" "}
          <span className="earned">{inr(earned)}</span>
        </p>
        <p className="summary-line" style={{ margin: "4px 0" }}>
          <span className="label">Spent:</span>{" "}
          <span className="spent">{inr(spent)}</span>
        </p>
        <p className="summary-line" style={{ margin: "8px 0 0" }}>
          <span className="label">Balance:</span>{" "}
          <span
            style={{
              fontWeight: 800,
              color: balance >= 0 ? "var(--credit)" : "var(--debit)",
            }}
          >
            {inr(balance)}
          </span>
        </p>
      </div>

      {/* Transaction list */}
      <div className="card">
        {loading && <p className="muted">Loading...</p>}
        {error && <div className="message error">{error}</div>}
        {!loading && !error && items.length === 0 && (
          <p className="muted">No transactions this month.</p>
        )}

        {!loading && items.length > 0 && (
          <table className="txn-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Details</th>
                <th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((t, i) => (
                <tr
                  key={t.id}
                  className="txn-clickable"
                  onClick={() => setEditing(t)}
                >
                  <td>{i + 1}</td>
                  <td>{formatShortDate(t.date)}</td>
                  <td>
                    <span className="txn-cat">
                      <span
                        className={`txn-badge ${
                          t.type === "credit" ? "badge-credit" : "badge-debit"
                        }`}
                      >
                        {t.type === "credit" ? "CR" : "DR"}
                      </span>{" "}
                      {describe(t)}
                    </span>
                    {t.type === "debit" && t.reason && (
                      <span className="txn-reason">{t.reason}</span>
                    )}
                  </td>
                  <td
                    className="num"
                    style={{
                      color:
                        t.type === "credit" ? "var(--credit)" : "var(--debit)",
                      fontWeight: 600,
                    }}
                  >
                    {t.type === "credit" ? "+" : "−"}
                    {inr(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && items.length > 0 && (
          <p className="muted" style={{ marginTop: 12, fontSize: 14 }}>
            Tap a transaction to edit or delete it.
          </p>
        )}
      </div>

      {editing && (
        <EditTransactionModal
          txn={editing}
          onClose={() => setEditing(null)}
          onSaved={refresh}
          onDeleted={refresh}
        />
      )}
    </main>
  );
}
