import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export default async function HomePage() {
  await requireAuth();

  return (
    <main>
      <div className="topbar">
        <h1 style={{ margin: 0 }}>TrackSpends</h1>
        <LogoutButton />
      </div>

      {/* Two large tabs side by side */}
      <div className="tab-row">
        <Link href="/debit" className="btn btn-debit">
          Debit
        </Link>
        <Link href="/credit" className="btn btn-credit">
          Credit
        </Link>
      </div>

      {/* Track and Commitments side by side */}
      <div className="tab-row">
        <Link href="/track" className="btn">
          Track
        </Link>
        <Link href="/commitments" className="btn btn-commitments">
          Commitments
        </Link>
      </div>

      {/* Dashboard */}
      <Link href="/dashboard" className="btn btn-dashboard">
        Dashboard
      </Link>
    </main>
  );
}
