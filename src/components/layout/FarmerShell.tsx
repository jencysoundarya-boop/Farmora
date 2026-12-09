"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Handshake,
  HelpCircle,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  Package,
  PieChart,
  Settings,
  Sparkles,
  Store,
  TrendingUp,
  Truck,
  X,
} from "lucide-react";
import { FarmoraLogo } from "@/components/ui/FarmoraLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { FarmerAIChat } from "@/components/ui/FarmerAIChat";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface NavGroup {
  id: string;
  labelKey: "nav_group_business" | "nav_group_intelligence" | "nav_group_operations";
  items: Array<{
    href: string;
    key:
      | "my_products"
      | "harvest_planner"
      | "buyer_offers"
      | "demand_forecasting"
      | "farmora_intelligence"
      | "market_intelligence"
      | "orders_earnings"
      | "logistics_pickup"
      | "profit_analytics";
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "business",
    labelKey: "nav_group_business",
    items: [
      { href: "/farmer/products", key: "my_products", icon: Package },
      { href: "/farmer/harvest-planner", key: "harvest_planner", icon: CalendarClock },
      { href: "/farmer/offers", key: "buyer_offers", icon: Handshake },
    ],
  },
  {
    id: "intelligence",
    labelKey: "nav_group_intelligence",
    items: [
      { href: "/farmer/intelligence", key: "farmora_intelligence", icon: Sparkles },
      { href: "/farmer/demand-forecasting", key: "demand_forecasting", icon: LineChart },
      { href: "/farmer/market-intelligence", key: "market_intelligence", icon: TrendingUp },
    ],
  },
  {
    id: "operations",
    labelKey: "nav_group_operations",
    items: [
      { href: "/farmer/orders", key: "orders_earnings", icon: ClipboardList },
      { href: "/farmer/logistics", key: "logistics_pickup", icon: Truck },
      { href: "/farmer/profit", key: "profit_analytics", icon: PieChart },
    ],
  },
];

export function FarmerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    business: true,
    intelligence: true,
    operations: true,
  });

  const initials = (user?.name || "F")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white">
      {/* A. Fixed Brand Section */}
      <div className="px-5 pt-5 pb-4 border-b border-[#E8EDE8] shrink-0">
        <FarmoraLogo variant="light" size="lg" href="/farmer" />
        <p className="text-xs font-medium text-[#718078] mt-1.5">
          {t("farmer_center")}
        </p>
      </div>

      {/* B & C. Independently Scrollable Navigation Menu */}
      <nav
        className="flex-1 overflow-y-auto p-3.5 space-y-3"
        aria-label="Farmer Navigation"
      >
          <Link
            href="/farmer"
            onClick={() => setDrawerOpen(false)}
            className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-[10px] text-sm transition-colors ${
              pathname === "/farmer"
                ? "bg-[#EAF5EC] text-[#0F4D2E] font-semibold"
                : "bg-white text-[#123F2B] font-medium hover:bg-[#F5F8F4]"
            }`}
          >
            {pathname === "/farmer" && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#0F4D2E]"
              />
            )}
            <LayoutDashboard className="w-[18px] h-[18px] text-[#0F4D2E] shrink-0" />
            <span className="truncate">{t("dashboard")}</span>
          </Link>

          {NAV_GROUPS.map((group) => {
            const isOpen = openGroups[group.id] ?? true;
            return (
              <div key={group.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold text-[#718078] uppercase tracking-wider hover:text-[#123F2B] cursor-pointer"
                >
                  <span>{t(group.labelKey)}</span>
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>

                {isOpen && (
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setDrawerOpen(false)}
                          className={`relative flex items-center gap-3 px-3.5 py-2 rounded-[10px] text-[13px] transition-colors ${
                            active
                              ? "bg-[#EAF5EC] text-[#0F4D2E] font-semibold"
                              : "bg-white text-[#123F2B] font-medium hover:bg-[#F5F8F4]"
                          }`}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#0F4D2E]"
                            />
                          )}
                          <Icon className="w-[17px] h-[17px] text-[#0F4D2E] shrink-0" />
                          <span className="truncate">{t(item.key)}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

      {/* D. Fixed Bottom Sidebar Section */}
      <div className="p-4 border-t border-[#E8EDE8] space-y-3 bg-white shrink-0">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-medium text-[#718078]">Language</span>
          <LanguageSwitcher variant="light" />
        </div>

        {user && (
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F8FAF8] border border-[#E8EDE8]">
            <div className="w-9 h-9 rounded-full bg-[#EAF5EC] text-[#0F4D2E] font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#123F2B] truncate">
                {user.name}
              </p>
              <p className="text-[11px] text-[#718078] truncate">
                {user.farmerProfile?.farmName || user.email}
              </p>
            </div>
          </div>
        )}

        <div className="space-y-1">
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-medium text-[#123F2B] hover:bg-[#F5F8F4] transition-colors"
          >
            <Store className="w-4 h-4 text-[#0F4D2E] shrink-0" />
            <span>View Marketplace</span>
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t("sign_out")}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* Desktop Fixed White Sidebar (260px) */}
      <aside className="hidden lg:flex lg:flex-col w-[260px] shrink-0 border-r border-[#E8EDE8] bg-white sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile / Tablet Compact Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#E8EDE8] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open farmer navigation"
            className="p-2 rounded-xl border border-[#E8EDE8] text-[#0F4D2E] hover:bg-[#F5F8F4] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <FarmoraLogo variant="light" size="sm" href="/farmer" />
        </div>
        <LanguageSwitcher variant="light" />
      </header>

      {/* Mobile / Tablet Slide-Out Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative w-[270px] max-w-[85vw] bg-white h-full border-r border-[#E8EDE8] shadow-xl z-10 flex flex-col overflow-y-auto">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#718078] hover:bg-[#F5F8F4] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main White Content Area */}
      <main className="flex-1 bg-white min-w-0 pb-20 sm:pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-4">
          <div className="border-t border-[#E8EDE8] pt-4 flex flex-wrap items-center gap-4 text-xs text-[#718078]">
            <Link href="/farmer/notifications" className="inline-flex items-center gap-1.5 hover:text-[#104D32]">
              <Bell className="w-3.5 h-3.5" /> Notifications
            </Link>
            <Link href="/farmer/settings" className="inline-flex items-center gap-1.5 hover:text-[#104D32]">
              <Settings className="w-3.5 h-3.5" /> Settings
            </Link>
            <Link href="/support" className="inline-flex items-center gap-1.5 hover:text-[#104D32]">
              <HelpCircle className="w-3.5 h-3.5" /> Help &amp; Support
            </Link>
          </div>
        </div>
      </main>

      <FarmerAIChat />

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Farmer quick navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E8EDE8] px-2 py-1.5 flex items-center justify-around"
      >
        {[
          { href: "/farmer", key: "dashboard" as const, icon: LayoutDashboard },
          { href: "/farmer/products", key: "my_products" as const, icon: Package },
          { href: "/farmer/offers", key: "buyer_offers" as const, icon: Handshake },
          { href: "/farmer/orders", key: "orders_earnings" as const, icon: ClipboardList },
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-medium ${
                active
                  ? "bg-[#EAF5EC] text-[#0F4D2E] font-semibold"
                  : "text-[#718078]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[68px]">{t(item.key)}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
