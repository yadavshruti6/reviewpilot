"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function NavUser() {
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((u) => setUser(u))
      .catch(() => setUser(null))
      .finally(() => setLoaded(true));
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.refresh();
  }

  if (!loaded) return <span className="w-20" />;
  if (!user) {
    return (
      <Link
        href="/login"
        className="rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
      >
        Sign in
      </Link>
    );
  }
  return (
    <span className="flex items-center gap-2">
      <span className="hidden max-w-32 truncate text-sm text-slate-300 sm:inline" title={user.email}>
        {user.name}
      </span>
      <button
        onClick={logout}
        className="rounded-md border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
      >
        Sign out
      </button>
    </span>
  );
}
