import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";

const PAYMENT_METHODS = ["CC", "CASH", "UPI"];
const SOURCES = ["Salary", "Loan"];

// PATCH /api/transactions/:id — edit a transaction (type stays the same).
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const db = await getDb();
  const _id = new ObjectId(id);
  const existing = await db.collection("transactions").findOne({ _id });
  if (!existing) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const update: Record<string, unknown> = {};

  // Amount
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "Amount must be a positive number." },
      { status: 400 }
    );
  }
  update.amount = amount;

  // Date
  if (typeof body.date === "string" && body.date) {
    const date = new Date(body.date);
    if (isNaN(date.getTime())) {
      return NextResponse.json({ error: "Invalid date." }, { status: 400 });
    }
    update.date = date;
  }

  // Type-specific fields
  if (existing.type === "debit") {
    const paymentMethod = String(body.paymentMethod || "");
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Payment method must be CC, CASH or UPI." },
        { status: 400 }
      );
    }
    const category =
      typeof body.category === "string" ? body.category.trim() : "";
    if (!category) {
      return NextResponse.json({ error: "Reason is required." }, { status: 400 });
    }
    update.paymentMethod = paymentMethod;
    update.category = category;
    update.reason = typeof body.reason === "string" ? body.reason.trim() : "";
  } else {
    const source = String(body.source || "");
    if (!SOURCES.includes(source)) {
      return NextResponse.json(
        { error: "Source must be Salary or Loan." },
        { status: 400 }
      );
    }
    update.source = source;
  }

  await db.collection("transactions").updateOne({ _id }, { $set: update });
  return NextResponse.json({ ok: true });
}

// DELETE /api/transactions/:id — remove a transaction.
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  const db = await getDb();
  const result = await db
    .collection("transactions")
    .deleteOne({ _id: new ObjectId(id) });

  if (result.deletedCount === 0) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
