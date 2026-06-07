import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { COMMITMENTS_SEED } from "@/config/commitments";
import { currentPeriod, isValidPeriod } from "@/lib/date";

// GET /api/commitments?period=YYYY-MM
//
// Returns the master commitment list (name + recurring amount) merged with the
// paid status for the requested month. On first run (empty collection) it
// auto-seeds the master list from src/config/commitments.json.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const period = searchParams.get("period") || currentPeriod();
  if (!isValidPeriod(period)) {
    return NextResponse.json({ error: "Invalid period." }, { status: 400 });
  }

  const db = await getDb();
  const commitmentsCol = db.collection("commitments");

  // Auto-seed the master list if it's empty.
  const count = await commitmentsCol.countDocuments();
  if (count === 0 && COMMITMENTS_SEED.length > 0) {
    await commitmentsCol.insertMany(
      COMMITMENTS_SEED.map((c, i) => ({
        name: c.name,
        amount: c.amount,
        order: i,
        createdAt: new Date(),
        updatedAt: new Date(),
      }))
    );
  }

  const masters = await commitmentsCol.find({}).sort({ order: 1, _id: 1 }).toArray();

  // Paid status for this month lives in `commitmentPayments`.
  const payments = await db
    .collection("commitmentPayments")
    .find({ period })
    .toArray();
  const paidMap = new Map<string, boolean>();
  for (const p of payments) {
    paidMap.set(String(p.commitmentId), !!p.paid);
  }

  let total = 0;
  const commitments = masters.map((m) => {
    total += typeof m.amount === "number" ? m.amount : 0;
    return {
      id: m._id.toString(),
      name: m.name,
      amount: typeof m.amount === "number" ? m.amount : 0,
      paid: paidMap.get(m._id.toString()) ?? false,
    };
  });

  return NextResponse.json({ period, total, commitments });
}
