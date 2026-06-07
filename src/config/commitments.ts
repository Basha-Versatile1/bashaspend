/**
 * Recurring monthly commitments — the master list.
 *
 * Edit the list in ONE place: src/config/commitments.json
 * Then either run `npm run seed`, or (on first load of an empty collection)
 * the app auto-seeds these into MongoDB.
 *
 * Each commitment has a `name` and a recurring monthly `amount`. The amount is
 * shared across every month (editable in the app). Paid status is tracked per
 * month separately.
 */
import seed from "./commitments.json";

export type CommitmentSeed = {
  name: string;
  amount: number;
};

export const COMMITMENTS_SEED: CommitmentSeed[] = seed as CommitmentSeed[];
