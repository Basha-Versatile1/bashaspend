"use client";

import Link from "next/link";
import { useState } from "react";
import { MONTH_NAMES, formatShortDate } from "@/lib/date";

type Mode = "month" | "year";

type MonthOption = { year: number; month: number; label: string };

type Txn = {
  id: string;
  amount: number;
  date: string;
  category: string | null;
  reason: string | null;
  paymentMethod: string | null;
};

function lastTwelveMonths(): MonthOption[] {
  const now = new Date();
  const out: MonthOption[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`,
    });
  }
  return out;
}

function availableYears(): number[] {
  const current = new Date().getFullYear();
  const out: number[] = [];
  for (let y = current; y >= current - 5; y--) out.push(y);
  return out;
}

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export default function TrackPage() {
  const months = lastTwelveMonths();
  const years = availableYears();

  const [mode, setMode] = useState<Mode>("month");
  const [selected, setSelected] = useState<MonthOption | null>(null);
  const [year, setYear] = useState(years[0]);

  const [items, setItems] = useState<Txn[]>([]);
  const [total, setTotal] = useState(0);
  const [yearTotal, setYearTotal] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function switchMode(next: Mode) {
    setMode(next);
    setSelected(null);
    setItems([]);
    setYearTotal(null);
    setError("");
  }

  async function openMonth(m: MonthOption) {
    setSelected(m);
    setItems([]);
    setError("");
    setBusy(true);
    try {
      const res = await fetch(
        `/api/transactions?year=${m.year}&month=${m.month}&type=debit`
      );
      if (res.ok) {
        const data = await res.json();
        // Show latest first (API returns oldest-first).
        setItems([...data.items].reverse());
        setTotal(data.total);
      } else {
        setError("Could not load spends.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function loadYear() {
    setYearTotal(null);
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/summary/year?year=${year}`);
      if (res.ok) {
        const data = await res.json();
        setYearTotal(data.spent);
      } else {
        setError("Could not load summary.");
      }
    } catch {
      setError("Something went wrong.");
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
        <h2 style={{ margin: 0 }}>Track</h2>
      </div>

      {/* Month / Year toggle */}
      <div className="tab-row">
        <button
          className={`btn ${mode === "month" ? "" : "btn-secondary"}`}
          onClick={() => switchMode("month")}
        >
          By Month
        </button>
        <button
          className={`btn ${mode === "year" ? "" : "btn-secondary"}`}
          onClick={() => switchMode("year")}
        >
          By Year
        </button>
      </div>

      {/* ----- MONTH MODE ----- */}
      {mode === "month" && !selected && (
        <div className="card">
          <p className="muted">Pick a month:</p>
          {months.map((m) => (
            <button
              key={`${m.year}-${m.month}`}
              className="btn btn-secondary"
              onClick={() => openMonth(m)}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      {mode === "month" && selected && (
        <div className="card">
          <button
            className="back-link"
            style={{ background: "none", border: "none", padding: 0, cursor: "pointer", marginBottom: 12 }}
            onClick={() => {
              setSelected(null);
              setItems([]);
              setError("");
            }}
          >
            ← All months
          </button>
          <h2>{selected.label}</h2>

          {busy && <p className="muted">Loading...</p>}
          {error && <div className="message error">{error}</div>}

          {!busy && !error && items.length === 0 && (
            <p className="muted">No spends recorded this month.</p>
          )}

          {!busy && items.length > 0 && (
            <>
              <table className="txn-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Reason / Notes</th>
                    <th className="num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((t, i) => (
                    <tr key={t.id}>
                      <td>{i + 1}</td>
                      <td>{formatShortDate(t.date)}</td>
                      <td>
                        <span className="txn-cat">{t.category || "—"}</span>
                        {t.reason && (
                          <span className="txn-reason">{t.reason}</span>
                        )}
                      </td>
                      <td className="num">{inr(t.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="txn-total-label">
                      Total spent
                    </td>
                    <td className="num txn-total-amount">{inr(total)}</td>
                  </tr>
                </tfoot>
              </table>
            </>
          )}
        </div>
      )}

      {/* ----- YEAR MODE ----- */}
      {mode === "year" && (
        <>
          <div className="card">
            <div className="field">
              <label htmlFor="year">Which year?</label>
              <select
                id="year"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn" onClick={loadYear} disabled={busy}>
              {busy ? "Loading..." : "Show total"}
            </button>
          </div>

          {error && <div className="message error">{error}</div>}

          {yearTotal !== null && (
            <div className="card total-card">
              <span className="label">Total spent in {year}</span>
              <span className="total-amount">{inr(yearTotal)}</span>
            </div>
          )}
        </>
      )}
    </main>
  );
}
