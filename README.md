# TrackSpends

A simple, mobile-first **personal daily expense tracker**. Single user, static login,
MongoDB storage. No charts, no analytics — just fast entry of debits/credits, monthly
and yearly totals, and a commitments checklist.

Built with **Next.js (App Router) + TypeScript + MongoDB**. Deploys to **Vercel**.

---

## Features

- **Static login** (10-digit username + 4-digit password), validated server-side.
- **Debit** entry: amount, payment method (CC / CASH / UPI), reason, date.
- **Credit** entry: amount, source (Salary / Loan), date.
- **Track**: pick a month → see Earned / Spent / Net (plain text).
- **Year**: pick a year → see Earned / Spent / Net (plain text).
- **Commitments**: recurring monthly bills (name + amount), per-month paid
  checkbox with a month selector, editable amounts, and a monthly total.

---

## 1. Local setup

Requirements: **Node.js 20+** and a MongoDB connection string (e.g. MongoDB Atlas).

```bash
# install dependencies
npm install

# create your local env file
cp .env.example .env.local
# then edit .env.local and fill in real values
```

### Environment variables (`.env.local`)

| Variable         | Description                                              |
| ---------------- | -------------------------------------------------------- |
| `MONGODB_URI`    | MongoDB connection string (I will supply this).          |
| `APP_USERNAME`   | Login username — exactly a **10-digit number**.          |
| `APP_PASSWORD`   | Login password — exactly a **4-digit number**.           |
| `SESSION_SECRET` | Long random string used to sign the session cookie.      |
| `MONGODB_DB`     | (Optional) database name. Defaults to `trackspends`.     |

Generate a session secret with:

```bash
openssl rand -base64 32
```

> **Never commit `.env.local`.** It is git-ignored. The repo can be public safely —
> all secrets live only in environment variables.

---

## 2. Run locally

```bash
npm run dev
```

Open http://localhost:3000 — you'll be redirected to the login screen.

---

## 3. Seed the commitments list

The list of commitments lives in **one place**: [`src/config/commitments.json`](src/config/commitments.json).
Edit it, then seed MongoDB:

```bash
npm run seed
```

This replaces existing commitments with the seed list. Use `node --env-file=.env.local scripts/seed.mjs --keep`
to insert only when the collection is empty.

> The app also **auto-seeds** these commitments the first time the Commitments page is
> opened against an empty collection, so seeding manually is optional.

---

## 4. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: TrackSpends"
git branch -M main
git remote add origin https://github.com/<your-username>/trackspends.git
git push -u origin main
```

The `.gitignore` already excludes `.env`, `.env.local`, and `node_modules`, so no
secrets are committed.

---

## 5. Deploy to Vercel

1. Push the repo to GitHub (step 4).
2. Go to [vercel.com](https://vercel.com) → **Add New… → Project** → import the GitHub repo.
3. In **Project Settings → Environment Variables**, add:
   - `MONGODB_URI`
   - `APP_USERNAME`
   - `APP_PASSWORD`
   - `SESSION_SECRET`
   - *(optional)* `MONGODB_DB`
4. Make sure your MongoDB cluster allows connections from Vercel. In **MongoDB Atlas →
   Network Access**, add `0.0.0.0/0` (allow from anywhere) or use the Atlas + Vercel
   integration.
5. Click **Deploy**. No extra build config is required.

After the first deploy, the Commitments page auto-seeds, or you can run `npm run seed`
locally against the production `MONGODB_URI`.

---

## Project structure

```
src/
  app/
    page.tsx               Home (Debit/Credit/Track/Year/Commitments)
    login/page.tsx         Login screen
    debit/page.tsx         Debit form
    credit/page.tsx        Credit form
    track/page.tsx         Month picker + month summary
    year/page.tsx          Year picker + year summary
    commitments/page.tsx   Commitments checklist
    api/
      login/route.ts            POST  validate credentials, set cookie
      logout/route.ts           POST  clear cookie
      transactions/route.ts     POST  create a debit/credit
      summary/month/route.ts    GET   month earned/spent (aggregation)
      summary/year/route.ts     GET   year earned/spent (aggregation)
      commitments/route.ts      GET   list (+ auto-seed)
      commitments/[id]/route.ts PATCH update paid status
  components/
    LogoutButton.tsx
  config/
    commitments.json       Edit the commitments seed list here
    commitments.ts
  lib/
    mongodb.ts             Cached MongoDB connection (serverless-safe)
    session.ts             Signed JWT session cookie (jose)
    auth.ts                Server-side auth helpers
    date.ts                Date helpers
  middleware.ts            Protects all pages/APIs behind login
```

## Data models

**`transactions`**

```
{ _id, type: "debit"|"credit", amount: Number, date: Date,
  paymentMethod: "CC"|"CASH"|"UPI"|null, reason: String|null,
  source: "Salary"|"Loan"|null, createdAt: Date }
```

**`commitments`** (master list — recurring monthly bills)

```
{ _id, name: String, amount: Number, order: Number,
  createdAt: Date, updatedAt: Date }
```

**`commitmentPayments`** (paid status, one per commitment per month)

```
{ _id, commitmentId: ObjectId, period: "YYYY-MM",
  paid: Boolean, updatedAt: Date }
```
