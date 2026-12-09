"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ClipboardList,
  Grid,
  Home,
  LogOut,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingCart,
  Tractor,
  User,
} from "lucide-react";
import { FarmoraLogo } from "@/components/ui/FarmoraLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";

const DISTRICTS = ["Coimbatore", "Thanjavur", "Nilgiris", "Dindigul", "All Locations"];

export function SiteHeader() {
  const { totalCount, district, setDistrict } = useCart();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const pathname = usePathname();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E6E1D3]">
        {/* Top Utility Bar */}
        <div className="bg-[#0F4D2E] text-white text-[11px] py-1.5 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <p className="truncate font-medium">{t("top_banner")}</p>
            <div className="hidden sm:flex items-center gap-4 shrink-0">
              <Link href="/business" className="hover:text-[#FFC20E] transition-colors flex items-center gap-1">
                <Building2 className="w-3 h-3" />
                {t("pazhamudhir_portal")}
              </Link>
              <Link href="/farmer" className="hover:text-[#FFC20E] transition-colors flex items-center gap-1">
                <Tractor className="w-3 h-3" />
                {t("farmer_portal")}
              </Link>
              <Link href="/admin" className="hover:text-[#FFC20E] transition-colors flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                {t("admin_portal")}
              </Link>
              <Link href="/support" className="hover:text-[#FFC20E] transition-colors">
                {t("support")}
              </Link>
            </div>
          </div>
        </div>

        {/* Main Header */}
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3 sm:gap-4">
          <FarmoraLogo showTagline size="md" />

          {/* Location Selector */}
          <div className="hidden lg:flex items-center gap-1.5 bg-[#FFF8E6] border border-[#E6E1D3] rounded-xl px-3 py-2 text-xs font-medium text-[#0F4D2E]">
            <MapPin className="w-4 h-4 text-[#4CAF50] shrink-0" />
            <select
              value={district}
              onChange={(e) =>
                setDistrict(e.target.value === "All Locations" ? "all" : e.target.value)
              }
              className="bg-transparent focus:outline-none cursor-pointer"
              aria-label="Select delivery location"
            >
              {DISTRICTS.map((d) => (
                <option key={d} value={d === "All Locations" ? "all" : d}>
                  {d === "All Locations" ? t("all_locations") : d}
                </option>
              ))}
            </select>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-md items-center bg-[#FFFDF7] border border-[#E6E1D3] focus-within:border-[#0F4D2E] rounded-xl px-3.5 py-2 transition-colors"
          >
            <Search className="w-4 h-4 text-[#5C6B61] mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("search_placeholder")}
              className="w-full bg-transparent text-sm focus:outline-none placeholder:text-[#5C6B61]/70"
            />
          </form>

          {/* Navigation & Actions */}
          <nav className="flex items-center gap-2 sm:gap-2.5">
            <LanguageSwitcher />

            <Link
              href="/shop"
              className={`hidden sm:inline-flex text-sm font-medium px-3 py-2 rounded-xl transition-colors ${
                pathname.startsWith("/shop")
                  ? "bg-[#E8F5E9] text-[#0F4D2E]"
                  : "text-[#16241B] hover:bg-[#FFF8E6]"
              }`}
            >
              {t("categories")}
            </Link>
            <Link
              href="/orders"
              className={`hidden sm:inline-flex text-sm font-medium px-3 py-2 rounded-xl transition-colors ${
                pathname.startsWith("/orders")
                  ? "bg-[#E8F5E9] text-[#0F4D2E]"
                  : "text-[#16241B] hover:bg-[#FFF8E6]"
              }`}
            >
              {t("orders")}
            </Link>

            <Link
              href="/cart"
              className="relative inline-flex items-center gap-1.5 bg-[#0F4D2E] text-white px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[#0A3821] transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">{t("cart")}</span>
              {totalCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-[#FFC20E] text-[#0F4D2E]">
                  {totalCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/account"
                  className="inline-flex items-center gap-1.5 bg-[#FFF8E6] border border-[#E6E1D3] text-[#0F4D2E] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium hover:border-[#0F4D2E]"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline max-w-[90px] truncate">
                    {user.name.split(" ")[0]}
                  </span>
                  {(user.unreadNotifications ?? 0) > 0 && (
                    <Bell className="w-3.5 h-3.5 text-[#FFC20E] fill-[#FFC20E]" />
                  )}
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    router.push("/");
                  }}
                  title={t("sign_out")}
                  className="p-2 rounded-xl text-[#5C6B61] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 bg-[#FFF8E6] border border-[#0F4D2E]/25 text-[#0F4D2E] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold hover:bg-[#FFC20E] transition-colors"
              >
                {t("sign_in")}
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Mobile Bottom Navigation (matches Design System reference) */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E6E1D3] px-2 py-1.5 flex items-center justify-around shadow-lg">
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
            pathname === "/" ? "text-[#0F4D2E] bg-[#E8F5E9]" : "text-[#5C6B61]"
          }`}
        >
          <Home className="w-4 h-4" />
          Home
        </Link>
        <Link
          href="/shop"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
            pathname.startsWith("/shop")
              ? "text-[#0F4D2E] bg-[#E8F5E9]"
              : "text-[#5C6B61]"
          }`}
        >
          <Grid className="w-4 h-4" />
          Categories
        </Link>
        <Link
          href="/cart"
          className="relative flex items-center justify-center w-11 h-11 -mt-4 rounded-2xl bg-[#0F4D2E] text-white shadow-md"
        >
          <ShoppingCart className="w-5 h-5" />
          {totalCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FFC20E] text-[#0F4D2E] text-[10px] font-bold flex items-center justify-center">
              {totalCount}
            </span>
          )}
        </Link>
        <Link
          href="/orders"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
            pathname.startsWith("/orders")
              ? "text-[#0F4D2E] bg-[#E8F5E9]"
              : "text-[#5C6B61]"
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          Orders
        </Link>
        <Link
          href={user ? "/account" : "/login"}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
            pathname.startsWith("/account")
              ? "text-[#0F4D2E] bg-[#E8F5E9]"
              : "text-[#5C6B61]"
          }`}
        >
          <User className="w-4 h-4" />
          Profile
        </Link>
      </div>
    </>
  );
}
