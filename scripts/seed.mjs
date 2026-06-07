// Seed the `commitments` master list from src/config/commitments.json.
//
// Usage:
//   npm run seed
// which runs:
//   node --env-file=.env.local scripts/seed.mjs
//
// By default this REPLACES the existing commitments (and clears their per-month
// paid records) with the seed list. Pass --keep to only insert when empty.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { MongoClient } from "mongodb";

const __dirname = dirname(fileURLToPath(import.meta.url));
const configPath = join(__dirname, "..", "src", "config", "commitments.json");

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("Missing MONGODB_URI. Set it in .env.local.");
  process.exit(1);
}

const dbName = process.env.MONGODB_DB || "trackspends";
const keepExisting = process.argv.includes("--keep");

const seed = JSON.parse(readFileSync(configPath, "utf8"));

const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db(dbName);
  const col = db.collection("commitments");

  const existing = await col.countDocuments();
  if (keepExisting && existing > 0) {
    console.log(`Collection already has ${existing} commitments; --keep set, nothing to do.`);
  } else {
    if (existing > 0) {
      await col.deleteMany({});
      // Old paid records reference deleted commitments — clear them too.
      await db.collection("commitmentPayments").deleteMany({});
      console.log(`Removed ${existing} existing commitments and their paid records.`);
    }
    const docs = seed.map((c, i) => ({
      name: c.name,
      amount: c.amount,
      order: i,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    const res = await col.insertMany(docs);
    console.log(`Inserted ${res.insertedCount} commitments.`);
  }

  // Ensure one paid record per (commitment, month).
  await db
    .collection("commitmentPayments")
    .createIndex({ commitmentId: 1, period: 1 }, { unique: true });
} catch (err) {
  console.error("Seed failed:", err);
  process.exit(1);
} finally {
  await client.close();
}
