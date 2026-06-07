import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";

const PAYMENT_METHODS = ["CC", "CASH", "UPI"];
const SOURCES = ["Salary", "Loan"];

// GET /api/transactions?year=2026&month=6&type=debit
// Returns the list of transactions for that month plus their total.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const year = Number(searchParams.get("year"));
  const month = Number(searchParams.get("month")); // 1-12
  const type = searchParams.get("type"); // optional: "debit" | "credit"

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return NextResponse.json(
      { error: "Provide a valid year and month (1-12)." },
      { status: 400 }
    );
  }

  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  const filter: Record<string, unknown> = { date: { $gte: start, $lt: end } };
  if (type === "debit" || type === "credit") filter.type = type;

  const db = await getDb();
  const docs = await db
    .collection("transactions")
    .find(filter)
    .sort({ date: 1, createdAt: 1 })
    .toArray();

  let total = 0;
  const items = docs.map((d) => {
    total += typeof d.amount === "number" ? d.amount : 0;
    return {
      id: d._id.toString(),
      type: d.type,
      amount: d.amount,
      date: d.date instanceof Date ? d.date.toISOString() : d.date,
      paymentMethod: d.paymentMethod ?? null,
      category: d.category ?? null,
      reason: d.reason ?? null,
      source: d.source ?? null,
    };
  });

  return NextResponse.json({ year, month, total, items });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const type = body.type;
  const amount = Number(body.amount);
  const dateStr = typeof body.date === "string" ? body.date : "";

  if (type !== "debit" && type !== "credit") {
    return NextResponse.json({ error: "Invalid type." }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "Amount must be a positive number." },
      { status: 400 }
    );
  }

  const date = dateStr ? new Date(dateStr) : new Date();
  if (isNaN(date.getTime())) {
    return NextResponse.json({ error: "Invalid date." }, { status: 400 });
  }

  const doc: {
    type: "debit" | "credit";
    amount: number;
    date: Date;
    paymentMethod: string | null;
    category: string | null;
    reason: string | null;
    source: string | null;
    createdAt: Date;
  } = {
    type,
    amount,
    date,
    paymentMethod: null,
    category: null,
    reason: null,
    source: null,
    createdAt: new Date(),
  };

  if (type === "debit") {
    const paymentMethod = String(body.paymentMethod || "");
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Payment method must be CC, CASH or UPI." },
        { status: 400 }
      );
    }
    doc.paymentMethod = paymentMethod;

    const category =
      typeof body.category === "string" ? body.category.trim() : "";
    if (!category) {
      return NextResponse.json(
        { error: "Reason is required." },
        { status: 400 }
      );
    }
    doc.category = category;
    doc.reason =
      typeof body.reason === "string" ? body.reason.trim() : "";
  } else {
    const source = String(body.source || "");
    if (!SOURCES.includes(source)) {
      return NextResponse.json(
        { error: "Source must be Salary or Loan." },
        { status: 400 }
      );
    }
    doc.source = source;
  }

  const db = await getDb();
  await db.collection("transactions").insertOne(doc);

  return NextResponse.json({ ok: true });
}
