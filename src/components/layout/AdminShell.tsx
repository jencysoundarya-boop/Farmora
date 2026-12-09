"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";
import { FarmoraLogo } from "@/components/ui/FarmoraLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";

const ADMIN_NAV = [
  { href: "/admin", key: "overview" as const, icon: LayoutDashboard },
  { href: "/admin/users", key: "users_farmers" as const, icon: Users },
  { href: "/admin/products", key: "products" as const, icon: Package },
  { href: "/admin/orders", key: "orders" as const, icon: ClipboardList },
  { href: "/admin/markets", key: "markets_prices" as const, icon: TrendingUp },
  { href: "/admin/settings", key: "settings" as const, icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FFFDF7]">
      <aside className="w-full lg:w-64 bg-[#0A3821] text-white flex flex-col justify-between shrink-0">
        <div>
          <div className="p-5 border-b border-white/10 flex items-center justify-between gap-2">
            <div>
              <FarmoraLogo variant="dark" size="lg" href="/admin" />
              <p className="hidden lg:flex items-center gap-1.5 text-[11px] text-[#FFC20E] font-medium mt-2">
                <BarChart3 className="w-3.5 h-3.5" /> {t("enterprise_ops")}
              </p>
            </div>
            <div className="lg:hidden">
              <LanguageSwitcher variant="dark" />
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#FFC20E] text-[#0F4D2E] font-semibold"
                      : "text-[#FFF8E6]/85 hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {t(item.key)}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-white/10 space-y-2.5">
          <div className="px-1">
            <LanguageSwitcher variant="dark" />
          </div>
          {user && (
            <div className="text-xs text-[#FFF8E6]/80 px-2">
              <p className="font-semibold text-white truncate">{user.name}</p>
              <p className="truncate text-[11px]">{user.email}</p>
            </div>
          )}
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#FFF8E6]/80 hover:bg-white/10"
          >
            <Store className="w-4 h-4" /> Storefront
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-200 hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
