import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";

// GET /api/summary/all — all-time totals across every transaction.
export async function GET() {
  const db = await getDb();
  const rows = await db
    .collection("transactions")
    .aggregate([{ $group: { _id: "$type", total: { $sum: "$amount" } } }])
    .toArray();

  let earned = 0;
  let spent = 0;
  for (const row of rows) {
    if (row._id === "credit") earned = row.total;
    if (row._id === "debit") spent = row.total;
  }

  return NextResponse.json({ earned, spent, balance: earned - spent });
}
