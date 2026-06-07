import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";

// GET /api/summary/month?year=2026&month=6   (month is 1-12)
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const year = Number(searchParams.get("year"));
  const month = Number(searchParams.get("month")); // 1-12

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return NextResponse.json(
      { error: "Provide a valid year and month (1-12)." },
      { status: 400 }
    );
  }

  // [start, end) range for the given month, in UTC.
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  const { earned, spent } = await sumRange(start, end);
  return NextResponse.json({ year, month, earned, spent, net: earned - spent });
}

async function sumRange(start: Date, end: Date) {
  const db = await getDb();
  const rows = await db
    .collection("transactions")
    .aggregate([
      { $match: { date: { $gte: start, $lt: end } } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ])
    .toArray();

  let earned = 0;
  let spent = 0;
  for (const row of rows) {
    if (row._id === "credit") earned = row.total;
    if (row._id === "debit") spent = row.total;
  }
  return { earned, spent };
}
