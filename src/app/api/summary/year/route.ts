import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";

// GET /api/summary/year?year=2026
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const year = Number(searchParams.get("year"));

  if (!Number.isInteger(year)) {
    return NextResponse.json({ error: "Provide a valid year." }, { status: 400 });
  }

  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year + 1, 0, 1));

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

  return NextResponse.json({ year, earned, spent, net: earned - spent });
}
