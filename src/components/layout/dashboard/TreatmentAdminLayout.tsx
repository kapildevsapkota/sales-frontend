"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { Role, useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { LogOut, Menu } from "lucide-react";
import { UserProfileDropdown } from "@/components/ui/user-profile-dropdown";

export default function TreatmentAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, logout, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  const roleMatches = String(user.role).replace(/[\s_-]/g, "").toLowerCase() ===
    String(Role.TreatmentAdmin).replace(/[\s_-]/g, "").toLowerCase();

  if (!roleMatches) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-gray-900">Access denied</h1>
          <p className="mt-2 text-sm text-gray-600">
            This page requires a Treatment Admin account.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            Go to your dashboard
          </Link>
        </div>
      </div>
    );
  }

  const menuItems = [
    {
      label: "Customers",
      href: "/treatment-admin/dashboard",
      active:
        pathname === "/treatment-admin/dashboard" ||
        pathname.startsWith("/treatment-admin/customers"),
    },
    {
      label: "Package Member",
      href: "/treatment-admin/package-member",
      active: pathname.startsWith("/treatment-admin/package-member"),
    },
    {
      label: "Bottle Member",
      href: "/treatment-admin/bottle-member",
      active: pathname.startsWith("/treatment-admin/bottle-member"),
    },
    {
      label: "Oil Inventory",
      href: "/treatment-admin/oil-inventory",
      active: pathname.startsWith("/treatment-admin/oil-inventory"),
    },
    {
      label: "Complaints",
      href: "/treatment-admin/complaints",
      active: pathname.startsWith("/treatment-admin/complaints"),
    },
    {
      label: "Reviews",
      href: "/treatment-admin/reviews",
      active: pathname.startsWith("/treatment-admin/reviews"),
    },
    {
      label: "Follow-Ups",
      href: "/treatment-admin/follow-ups",
      active: pathname.startsWith("/treatment-admin/follow-ups"),
    },
    {
      label: "Reports",
      href: "/treatment-admin/reports",
      active: pathname.startsWith("/treatment-admin/reports"),
    },
    {
      label: "Transfer Logs",
      href: "/treatment-admin/transfers",
      active: pathname.startsWith("/treatment-admin/transfers"),
    },
    {
      label: "Create Treatment Staff",
      href: "/treatment-admin/users/create",
      active: pathname.startsWith("/treatment-admin/users"),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-20 w-full border-b bg-white shadow-sm">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <div className="flex flex-shrink-0 items-center gap-2">
                <Image
                  src="/image.png"
                  alt="Logo"
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full object-contain"
                />
                <span className="hidden whitespace-nowrap text-lg font-bold tracking-tight text-gray-800 sm:inline">
                  Treatment Admin
                </span>
              </div>
              <nav className="ml-2 hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto md:flex">
                {menuItems.map((item) => (
                  <Button
                    key={item.label}
                    variant={item.active ? "secondary" : "ghost"}
                    className={cn(
                      "flex h-10 items-center rounded-md px-3 transition-colors hover:bg-gray-100",
                      item.active && "bg-teal-50 font-medium text-teal-600",
                    )}
                    asChild
                  >
                    <Link href={item.href} className="text-sm">
                      {item.label}
                    </Link>
                  </Button>
                ))}
              </nav>
            </div>

            <div className="hidden items-center gap-4 md:flex">
              <span className="text-sm text-gray-600">
                Hi, <strong className="text-gray-800">{user?.first_name || user?.username}</strong>
              </span>
              <UserProfileDropdown variant="compact" showAdminSettings={false} />
            </div>

            <div className="flex items-center md:hidden">
              <UserProfileDropdown variant="compact" showAdminSettings={false} />
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="cursor-pointer">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-64 p-4">
                  <div className="mt-6 flex flex-col space-y-2">
                    {menuItems.map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        className={cn(
                          "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                          item.active
                            ? "bg-teal-50 text-teal-700"
                            : "text-gray-700 hover:bg-gray-100",
                        )}
                      >
                        {item.label}
                      </Link>
                    ))}
                    <div className="border-t pt-4">
                      <Button
                        onClick={() => logout()}
                        variant="outline"
                        size="sm"
                        className="w-full cursor-pointer gap-1.5 border-rose-200 text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" /> Logout
                      </Button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
