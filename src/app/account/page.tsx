"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Heart, MapPin, User } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";
import { ProductCard, ProductCardData } from "@/components/ui/ProductCard";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  link?: string | null;
}

export default function AccountPage() {
  const { user, loading } = useAuth();
  const [wishlist, setWishlist] = useState<Array<{ id: string; product: ProductCardData }>>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/wishlist")
      .then((r) => r.json())
      .then((d) => setWishlist(d.wishlist || []));
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => setNotifications(d.notifications || []));
  }, [user]);

  const markAllRead = async () => {
    await fetch("/api/notifications", { method: "PATCH", body: JSON.stringify({}) });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F4D2E]">
          My Account
        </h1>

        {!loading && !user ? (
          <div className="bg-white rounded-2xl border border-[#E6E1D3] p-8 text-center space-y-4">
            <p className="text-sm text-[#5C6B61]">
              Sign in to view your profile, saved addresses, wishlist, and
              notifications.
            </p>
            <Link href="/login">
              <Button>Sign In</Button>
            </Link>
          </div>
        ) : user ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Profile */}
              <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#E8F5E9] text-[#0F4D2E] flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-[#0F4D2E]">{user.name}</h2>
                    <p className="text-xs text-[#5C6B61]">{user.email}</p>
                  </div>
                </div>
                <p className="text-xs font-semibold text-[#4CAF50] uppercase">
                  Role: {user.role.replace("_", " ")}
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  {user.role === "FARMER" && (
                    <Link href="/farmer">
                      <Button size="sm">Open Farmer Panel</Button>
                    </Link>
                  )}
                  {user.role === "ADMIN" && (
                    <Link href="/admin">
                      <Button size="sm">Open Admin Panel</Button>
                    </Link>
                  )}
                  {user.role === "BUSINESS_BUYER" && (
                    <Link href="/business">
                      <Button size="sm">Open Bulk Portal</Button>
                    </Link>
                  )}
                </div>
              </div>

              {/* Saved Addresses */}
              <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-3">
                <h2 className="font-bold text-[#0F4D2E] flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-[#4CAF50]" />
                  Saved Addresses
                </h2>
                {user.addresses && user.addresses.length > 0 ? (
                  <div className="space-y-2">
                    {user.addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="text-xs bg-[#FFF8E6]/60 border border-[#E6E1D3] rounded-xl p-3"
                      >
                        <p className="font-semibold text-[#0F4D2E]">
                          {addr.label} — {addr.fullName}
                        </p>
                        <p className="text-[#5C6B61]">
                          {addr.line1}, {addr.city} - {addr.pincode}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#5C6B61]">
                    Addresses added during checkout will appear here.
                  </p>
                )}
              </div>

              {/* Notifications */}
              <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-[#0F4D2E] flex items-center gap-2 text-sm">
                    <Bell className="w-4 h-4 text-[#FFC20E]" />
                    Notifications
                  </h2>
                  {notifications.some((n) => !n.isRead) && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] font-semibold text-[#0F4D2E] underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#5C6B61]">No notifications yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`text-xs p-3 rounded-xl border ${
                          n.isRead
                            ? "bg-white border-[#E6E1D3]"
                            : "bg-[#E8F5E9]/60 border-[#4CAF50]/40"
                        }`}
                      >
                        <p className="font-semibold text-[#0F4D2E]">{n.title}</p>
                        <p className="text-[#5C6B61] mt-0.5">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Wishlist */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#0F4D2E] flex items-center gap-2">
                <Heart className="w-5 h-5 text-red-500" />
                Saved Wishlist
              </h2>
              {wishlist.length === 0 ? (
                <p className="text-sm text-[#5C6B61]">
                  Tap the heart icon on any product to save it here.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {wishlist.map((w) => (
                    <ProductCard key={w.id} product={w.product} />
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
