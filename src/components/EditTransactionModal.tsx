"use client";

import { useState } from "react";
import BigSelect from "@/components/BigSelect";
import ConfirmModal from "@/components/ConfirmModal";
import { DEBIT_CATEGORIES } from "@/config/categories";

export type EditTxn = {
  id: string;
  type: "debit" | "credit";
  amount: number;
  date: string; // ISO
  category: string | null;
  reason: string | null;
  paymentMethod: string | null;
  source: string | null;
};

type Props = {
  txn: EditTxn;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
};

function isoToInputDate(iso: string): string {
  return iso ? iso.slice(0, 10) : "";
}

export default function EditTransactionModal({
  txn,
  onClose,
  onSaved,
  onDeleted,
}: Props) {
  const [amount, setAmount] = useState(String(txn.amount));
  const [date, setDate] = useState(isoToInputDate(txn.date));
  const [paymentMethod, setPaymentMethod] = useState(txn.paymentMethod || "CC");
  const [category, setCategory] = useState(txn.category || "");
  const [reason, setReason] = useState(txn.reason || "");
  const [source, setSource] = useState(txn.source || "Salary");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<null | "save" | "delete">(null);

  function askSave() {
    setError("");
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Enter a valid positive amount.");
      return;
    }
    if (txn.type === "debit" && !category) {
      setError("Please select a reason.");
      return;
    }
    setConfirm("save");
  }

  async function doSave() {
    setBusy(true);
    setError("");
    try {
      const payload =
        txn.type === "debit"
          ? { amount: Number(amount), date, paymentMethod, category, reason }
          : { amount: Number(amount), date, source };
      const res = await fetch(`/api/transactions/${txn.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setConfirm(null);
        onSaved();
      } else {
        const data = await res.json().catch(() => ({}));
        setConfirm(null);
        setError(data.error || "Could not save.");
      }
    } catch {
      setConfirm(null);
      setError("Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function doDelete() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/transactions/${txn.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setConfirm(null);
        onDeleted();
      } else {
        setConfirm(null);
        setError("Could not delete.");
      }
    } catch {
      setConfirm(null);
      setError("Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card edit-modal-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ textAlign: "center" }}>
          Edit {txn.type === "credit" ? "Credit" : "Debit"}
        </h2>

        {error && <div className="message error">{error}</div>}

        <div className="field">
          <label htmlFor="edit-amount">Amount</label>
          <input
            id="edit-amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        {txn.type === "debit" ? (
          <>
            <div className="field">
              <label htmlFor="edit-method">Payment Method</label>
              <select
                id="edit-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="CC">CC</option>
                <option value="CASH">CASH</option>
                <option value="UPI">UPI</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="edit-category">Reason</label>
              <BigSelect
                id="edit-category"
                value={category}
                onChange={setCategory}
                options={DEBIT_CATEGORIES}
                placeholder="— Select reason —"
              />
            </div>

            <div className="field">
              <label htmlFor="edit-notes">Notes (optional)</label>
              <textarea
                id="edit-notes"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </>
        ) : (
          <div className="field">
            <label htmlFor="edit-source">Source</label>
            <select
              id="edit-source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              <option value="Salary">Salary</option>
              <option value="Loan">Loan</option>
            </select>
          </div>
        )}

        <div className="field">
          <label htmlFor="edit-date">Date</label>
          <input
            id="edit-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <button className="btn" onClick={askSave} disabled={busy}>
          {busy ? "Saving..." : "Save"}
        </button>
        <button
          className="btn btn-debit"
          onClick={() => setConfirm("delete")}
          disabled={busy}
        >
          Delete
        </button>
        <button className="btn btn-secondary" onClick={onClose} disabled={busy}>
          Close
        </button>
      </div>

      <ConfirmModal
        open={confirm === "save"}
        message="Are you sure you want to save?"
        busy={busy}
        onConfirm={doSave}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmModal
        open={confirm === "delete"}
        message="Delete this transaction?"
        confirmLabel="Yes, delete"
        busy={busy}
        onConfirm={doDelete}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
