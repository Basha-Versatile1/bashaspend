"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MONTH_NAMES, formatShortDate } from "@/lib/date";
import EditTransactionModal, {
  EditTxn,
} from "@/components/EditTransactionModal";

type Txn = EditTxn;

type MonthOption = { value: string; year: number; month: number; label: string };

type Group = { key: string; total: number; items: Txn[] };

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

function groupBy(list: Txn[], keyFn: (t: Txn) => string): Group[] {
  const map = new Map<string, Group>();
  for (const t of list) {
    const k = keyFn(t) || "—";
    if (!map.has(k)) map.set(k, { key: k, total: 0, items: [] });
    const g = map.get(k)!;
    g.total += t.amount;
    g.items.push(t);
  }
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

export default function DashboardPage() {
  const months = lastTwelveMonths();
  const [selected, setSelected] = useState(months[0].value);
  const [items, setItems] = useState<Txn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overall, setOverall] = useState<number | null>(null);
  const [editing, setEditing] = useState<Txn | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());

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
      /* best-effort */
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

  function toggleGroup(id: string) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const debits = items.filter((t) => t.type === "debit");
  const credits = items.filter((t) => t.type === "credit");
  const earned = credits.reduce((s, t) => s + t.amount, 0);
  const spent = debits.reduce((s, t) => s + t.amount, 0);
  const balance = earned - spent;

  const expenseGroups = groupBy(debits, (t) => t.category || "—");
  const incomeGroups = groupBy(credits, (t) => t.source || "—");

  function renderGroups(groups: Group[], prefix: string, neg: boolean) {
    return groups.map((g) => {
      const id = `${prefix}:${g.key}`;
      const isOpen = open.has(id);
      return (
        <div className="group" key={id}>
          <button className="group-header" onClick={() => toggleGroup(id)}>
            <span className="group-caret">{isOpen ? "▾" : "▸"}</span>
            <span className="group-name">{g.key}</span>
            <span className="group-count">({g.items.length})</span>
            <span className={`group-total ${neg ? "spent" : "earned"}`}>
              {inr(g.total)}
            </span>
          </button>
          {isOpen && (
            <div className="group-items">
              {g.items.map((t) => (
                <button
                  key={t.id}
                  className="group-item"
                  onClick={() => setEditing(t)}
                >
                  <span className="gi-date">{formatShortDate(t.date)}</span>
                  <span className="gi-note">
                    {t.type === "debit" ? t.reason || "" : t.source || ""}
                  </span>
                  <span className={`num ${neg ? "spent" : "earned"}`}>
                    {neg ? "−" : "+"}
                    {inr(t.amount)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    });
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

      {loading && (
        <div className="card">
          <p className="muted">Loading...</p>
        </div>
      )}
      {error && <div className="message error">{error}</div>}

      {/* Expenses grouped by reason */}
      {!loading && (
        <div className="card">
          <h3 className="section-title">Expenses (by reason)</h3>
          {expenseGroups.length === 0 ? (
            <p className="muted">No expenses this month.</p>
          ) : (
            <>
              {renderGroups(expenseGroups, "d", true)}
              <div className="group-total-row">
                <span>Total spent</span>
                <span className="spent">{inr(spent)}</span>
              </div>
            </>
          )}
        </div>
      )}

      {/* Income grouped by source */}
      {!loading && incomeGroups.length > 0 && (
        <div className="card">
          <h3 className="section-title">Income (by source)</h3>
          {renderGroups(incomeGroups, "c", false)}
          <div className="group-total-row">
            <span>Total earned</span>
            <span className="earned">{inr(earned)}</span>
          </div>
        </div>
      )}

      {!loading && items.length > 0 && (
        <p className="muted" style={{ fontSize: 14 }}>
          Tap a reason to expand, then tap an entry to edit or delete it.
        </p>
      )}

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
