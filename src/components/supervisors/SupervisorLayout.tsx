"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Package, LogOut, Boxes } from "lucide-react";
import { useAuth, Role } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

export function SupervisorLayout({
  children,
  role,
  title,
}: {
  children: React.ReactNode;
  role?: Role;
  title?: string;
}) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const supervisorRole = role ?? (pathname.startsWith("/inventory-supervisor")
    ? Role.InventorySupervisor
    : Role.OrderSupervisor);
  const supervisorTitle = title ?? (supervisorRole === Role.InventorySupervisor
    ? "Inventory Supervisor"
    : "Order Supervisor");
  const normalizeRole = (value: unknown) =>
    String(value ?? "").replace(/[\s_-]/g, "").toLowerCase();
  const roleMatches = normalizeRole(user?.role) === normalizeRole(supervisorRole);

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-gray-50">
        <p className="text-sm text-gray-500">Loading your workspace…</p>
      </div>
    );
  }

  if (!user || !roleMatches) {
    return (
      <div className="grid min-h-screen place-items-center bg-gray-50">
        <div className="max-w-md px-6 text-center">
          <p className="text-sm text-gray-600">
            {!user
              ? "Redirecting to sign in…"
              : `This page requires ${supervisorRole}. Your account role is ${String(user.role)}.`}
          </p>
          {user && !roleMatches && (
            <Link
              href="/dashboard"
              className="mt-4 inline-flex rounded-md bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
            >
              Go to your dashboard
            </Link>
          )}
        </div>
      </div>
    );
  }

  const baseHref =
    supervisorRole === Role.InventorySupervisor
      ? "/inventory-supervisor"
      : "/order-supervisor";

  const navItems = [
    ...(supervisorRole === Role.InventorySupervisor
      ? [
          {
            label: "Franchise Inventory",
            href: "/inventory-supervisor",
            icon: Boxes,
            active: pathname === "/inventory-supervisor",
          },
        ]
      : [
          {
            label: "Orders",
            href: baseHref,
            icon: Package,
            active: pathname.startsWith(baseHref),
          },
        ]),
  ];

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <header className="sticky top-0 z-30 border-b bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href={baseHref} className="flex items-center gap-2">
              <span className="text-lg font-bold text-gray-900">{supervisorTitle}</span>
            </Link>
            <nav className="flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      item.active
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-gray-700 sm:inline">
              {user.first_name} {user.last_name}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => logout()}
              className="gap-1.5"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className={`mx-auto w-full flex-1 px-3 py-6 sm:px-6 ${supervisorRole === Role.OrderSupervisor ? "max-w-none" : "max-w-7xl"}`}>
        {children}
      </main>
    </div>
  );
}
