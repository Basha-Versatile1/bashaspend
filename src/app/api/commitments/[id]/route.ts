import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { isValidPeriod } from "@/lib/date";

// PATCH /api/commitments/:id
//   { period: "YYYY-MM", paid: boolean }  -> set paid status for that month
//   { amount: number }                    -> update the recurring amount (all months)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  let body: { period?: unknown; paid?: unknown; amount?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const db = await getDb();
  const commitmentId = new ObjectId(id);

  // Make sure the commitment exists.
  const exists = await db
    .collection("commitments")
    .findOne({ _id: commitmentId }, { projection: { _id: 1 } });
  if (!exists) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  // --- Update recurring amount (applies to all months) ---
  if (body.amount !== undefined) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      return NextResponse.json(
        { error: "Amount must be a non-negative number." },
        { status: 400 }
      );
    }
    await db
      .collection("commitments")
      .updateOne(
        { _id: commitmentId },
        { $set: { amount, updatedAt: new Date() } }
      );
    return NextResponse.json({ ok: true, amount });
  }

  // --- Set paid status for a specific month ---
  if (body.paid !== undefined) {
    if (typeof body.paid !== "boolean") {
      return NextResponse.json(
        { error: "Field 'paid' must be a boolean." },
        { status: 400 }
      );
    }
    const period = String(body.period || "");
    if (!isValidPeriod(period)) {
      return NextResponse.json(
        { error: "A valid 'period' (YYYY-MM) is required." },
        { status: 400 }
      );
    }
    await db.collection("commitmentPayments").updateOne(
      { commitmentId, period },
      { $set: { paid: body.paid, updatedAt: new Date() } },
      { upsert: true }
    );
    return NextResponse.json({ ok: true, period, paid: body.paid });
  }

  return NextResponse.json(
    { error: "Nothing to update. Provide 'amount' or 'paid'+'period'." },
    { status: 400 }
  );
}
