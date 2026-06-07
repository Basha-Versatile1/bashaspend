import { MongoClient, Db } from "mongodb";

// Database name: override with MONGODB_DB, otherwise defaults to "trackspends".
const DB_NAME = process.env.MONGODB_DB || "trackspends";

type GlobalWithMongo = typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>;
};

// Connect lazily (inside getDb) so importing this module during `next build`
// does not require MONGODB_URI to be present. The client promise is cached on
// globalThis so a single connection is reused across hot-reloads (dev) and
// across serverless invocations on Vercel.
function getClientPromise(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "Missing MONGODB_URI environment variable. Set it in .env.local (local) or the Vercel dashboard (production)."
    );
  }

  const g = globalThis as GlobalWithMongo;
  if (!g._mongoClientPromise) {
    g._mongoClientPromise = new MongoClient(uri).connect();
  }
  return g._mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  return client.db(DB_NAME);
}
