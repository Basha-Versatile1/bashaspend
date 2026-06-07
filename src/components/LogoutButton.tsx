"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      className="back-link"
      onClick={logout}
      disabled={busy}
      style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
    >
      {busy ? "..." : "Logout"}
    </button>
  );
}
