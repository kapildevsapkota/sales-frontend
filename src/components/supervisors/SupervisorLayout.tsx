"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, Role } from "@/contexts/AuthContext";

export function SupervisorLayout({ children, role, title }: { children: React.ReactNode; role: Role; title: string }) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  if (isLoading) return <div className="p-10">Loading…</div>;
  if (user?.role !== role) {
    if (user) router.replace("/dashboard");
    return <div className="p-10">Access denied.</div>;
  }
  return <div className="min-h-screen bg-slate-50">
    <header className="flex items-center justify-between bg-indigo-700 px-6 py-4 text-white">
      <div><strong>{title}</strong><nav className="mt-2 flex gap-4 text-sm">
        <Link className={pathname === "/inventory-supervisor" ? "underline" : ""} href="/inventory-supervisor">Dashboard</Link>
        {role === Role.OrderSupervisor && <Link className={pathname.startsWith("/order-supervisor/orders") ? "underline" : ""} href="/order-supervisor/orders">Search orders</Link>}
      </nav></div>
      <button className="text-sm underline" onClick={() => logout()}>Sign out</button>
    </header>
    <main className="mx-auto max-w-7xl p-6">{children}</main>
  </div>;
}
