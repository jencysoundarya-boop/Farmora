"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  IndianRupee,
  Lightbulb,
  MapPin,
  Package,
  Plus,
  Sprout,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { MetricCard } from "@/components/ui/MetricCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatShortDate, parseImages } from "@/lib/format";

interface DashboardData {
  farmer: {
    farmName: string;
    district: string;
    location: string;
    verificationStatus: string;
  };
  metrics: {
    totalProducts: number;
    activeListings: number;
    activeOrders: number;
    newOrders: number;
    completedOrders: number;
    totalOrders: number;
    totalSales: number;
    thisMonthSales: number;
    settledEarnings: number;
    pendingEarnings: number;
    lowStockCount: number;
  };
  salesSeries: Array<{
    date: string;
    iso: string;
    revenue: number;
    orders: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    buyerName: string;
    buyerType: string;
    createdAt: string;
    farmerAmount: number;
    productsCount: number;
    paymentStatus: string;
    fulfillmentStatus: string;
  }>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    stockQty: number;
    lowStockThreshold: number;
    unit: string;
    imagesJson: string;
  }>;
  upcomingHarvests: Array<{
    id: string;
    productName: string;
    expectedDate: string;
    expectedQty: number;
    unit: string;
    status: string;
    _count: { interests: number };
  }>;
  marketSnapshot: {
    available: boolean;
    productName: string;
    unit: string;
    marketAverage: number | null;
    suggestedMin: number | null;
    suggestedMax: number | null;
    trendPercent: number;
    trendDirection: string;
    lastUpdated: string | null;
    sourceLabel: string;
    isVerifiedSource: boolean;
  } | null;
  smartInsights: Array<{
    id: string;
    type: "warning" | "info" | "action";
    message: string;
    href: string;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
  }>;
}

export default function FarmerDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [salesRange, setSalesRange] = useState<7 | 30 | 90>(30);
  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const loadDashboard = () => {
    fetch("/api/farmer/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "FARMER") {
      setLoading(false);
      return;
    }
    loadDashboard();
  }, [user, authLoading]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const filteredSalesSeries = useMemo(() => {
    if (!data?.salesSeries) return [];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - salesRange);
    return data.salesSeries.filter((s) => new Date(s.iso) >= cutoff);
  }, [data, salesRange]);

  const periodTotals = useMemo(() => {
    return {
      revenue: filteredSalesSeries.reduce((s, d) => s + d.revenue, 0),
      orders: filteredSalesSeries.reduce((s, d) => s + d.orders, 0),
    };
  }, [filteredSalesSeries]);

  const unreadCount =
    data?.notifications?.filter((n) => !n.isRead).length ?? 0;

  const markNotificationsRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    loadDashboard();
  };

  return (
    <FarmerShell>
      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="h-16 bg-[#F5F8F4] rounded-2xl" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-[#F5F8F4] rounded-2xl" />
            ))}
          </div>
          <div className="h-72 bg-[#F5F8F4] rounded-2xl" />
        </div>
      ) : !user || user.role !== "FARMER" ? (
        <div className="bg-white rounded-2xl border border-[#E8EDE8] p-8 text-center space-y-4">
          <Sprout className="w-10 h-10 text-[#4CAF50] mx-auto" />
          <h1 className="text-xl font-bold text-[#123F2B]">
            Farmer Account Required
          </h1>
          <p className="text-sm text-[#718078]">
            Sign in with a Farmer account (e.g. demo <strong>siva@farmora.in</strong>)
            to access your Command Center.
          </p>
          <Link href="/login?redirect=/farmer">
            <Button>Sign In as Farmer</Button>
          </Link>
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Welcome Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E8EDE8]">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-[#123F2B]">
                  Good Morning, {user.name}!
                </h1>
                {data.farmer.verificationStatus === "APPROVED" ? (
                  <Badge variant="success">Verified Farm</Badge>
                ) : (
                  <Badge variant="warning">
                    Verification: {data.farmer.verificationStatus}
                  </Badge>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#718078] flex items-center gap-1.5 mt-1">
                <MapPin className="w-3.5 h-3.5 text-[#4CAF50]" />
                {data.farmer.farmName} • {data.farmer.location},{" "}
                {data.farmer.district}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative p-2.5 rounded-xl border border-[#E8EDE8] bg-white text-[#123F2B] hover:bg-[#F5F8F4] cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FFC20E] text-[#0F4D2E] text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E8EDE8] rounded-2xl shadow-xl p-4 z-40 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-[#123F2B]">
                        Notifications
                      </p>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markNotificationsRead}
                          className="text-[11px] font-semibold text-[#0F4D2E] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {data.notifications.length === 0 ? (
                        <p className="text-xs text-[#718078]">
                          No notifications yet.
                        </p>
                      ) : (
                        data.notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-2.5 rounded-xl border text-xs ${
                              n.isRead
                                ? "bg-white border-[#E8EDE8]"
                                : "bg-[#EAF5EC]/60 border-[#4CAF50]/30"
                            }`}
                          >
                            <p className="font-semibold text-[#123F2B]">
                              {n.title}
                            </p>
                            <p className="text-[#718078] mt-0.5">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link href="/farmer/market-intelligence">
                <Button size="sm" variant="accent">
                  <TrendingUp className="w-4 h-4" /> {t("market_intelligence")}
                </Button>
              </Link>
            </div>
          </div>

          {data.farmer.verificationStatus !== "APPROVED" && (
            <div className="bg-[#FFF7D6] border border-[#FFC20E]/60 text-[#6B4E2E] rounded-2xl p-4 text-sm flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>
                Your farm onboarding is currently{" "}
                <strong>{data.farmer.verificationStatus}</strong>. Once an Admin
                approves your farm, you can publish active produce listings.
              </span>
            </div>
          )}

          {/* 4 Balanced KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title={t("total_products")}
              value={data.metrics.totalProducts}
              subtitle={`${data.metrics.activeListings} active listings`}
              icon={<Package className="w-5 h-5" />}
            />
            <MetricCard
              title={t("active_orders")}
              value={data.metrics.activeOrders}
              subtitle={`${data.metrics.completedOrders} completed • ${data.metrics.newOrders} new`}
              icon={<ClipboardList className="w-5 h-5" />}
              accent="yellow"
            />
            <MetricCard
              title={t("total_sales")}
              value={`₹${data.metrics.totalSales.toFixed(0)}`}
              subtitle={`₹${data.metrics.thisMonthSales.toFixed(0)} this month`}
              icon={<IndianRupee className="w-5 h-5" />}
            />
            <MetricCard
              title={t("pending_payout")}
              value={`₹${data.metrics.pendingEarnings.toFixed(0)}`}
              subtitle={`Settled: ₹${data.metrics.settledEarnings.toFixed(0)}`}
              icon={<Wallet className="w-5 h-5" />}
              accent="earth"
            />
          </div>

          {/* Quick Actions + More Dropdown */}
          <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#718078] uppercase tracking-wider">
              {t("quick_actions")}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/farmer/products">
                <Button size="sm">
                  <Plus className="w-3.5 h-3.5" /> {t("add_product")}
                </Button>
              </Link>
              <Link href="/farmer/harvest-planner">
                <Button size="sm" variant="secondary">
                  <CalendarClock className="w-3.5 h-3.5" /> Add Harvest Plan
                </Button>
              </Link>
              <Link href="/farmer/products">
                <Button size="sm" variant="secondary">
                  <Boxes className="w-3.5 h-3.5" /> Update Inventory
                </Button>
              </Link>
              <Link href="/farmer/orders">
                <Button size="sm" variant="secondary">
                  <ClipboardList className="w-3.5 h-3.5" /> View Orders
                </Button>
              </Link>

              <div ref={moreRef} className="relative">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setMoreOpen((m) => !m)}
                >
                  More <ChevronDown className="w-3.5 h-3.5" />
                </Button>
                {moreOpen && (
                  <div className="absolute right-0 mt-1.5 w-48 bg-white border border-[#E8EDE8] rounded-xl shadow-lg py-1.5 z-30 text-xs">
                    <Link
                      href="/farmer/offers"
                      className="block px-3.5 py-2 text-[#123F2B] hover:bg-[#F5F8F4] font-medium"
                    >
                      Buyer Offers
                    </Link>
                    <Link
                      href="/farmer/market-intelligence"
                      className="block px-3.5 py-2 text-[#123F2B] hover:bg-[#F5F8F4] font-medium"
                    >
                      Market Intelligence
                    </Link>
                    <Link
                      href="/farmer/profit"
                      className="block px-3.5 py-2 text-[#123F2B] hover:bg-[#F5F8F4] font-medium"
                    >
                      View Earnings & Profit
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sales Overview + Market Intelligence Highlight Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#123F2B]">
                    {t("sales_overview")}
                  </h2>
                  <p className="text-xs text-[#718078]">
                    Period Total:{" "}
                    <strong className="text-[#123F2B]">
                      ₹{periodTotals.revenue}
                    </strong>{" "}
                    across <strong>{periodTotals.orders}</strong> order(s)
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-[#E8EDE8] p-0.5 bg-[#F8FAF8]">
                  {([7, 30, 90] as const).map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setSalesRange(days)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        salesRange === days
                          ? "bg-[#0F4D2E] text-white"
                          : "text-[#718078] hover:text-[#123F2B]"
                      }`}
                    >
                      {days}D
                    </button>
                  ))}
                </div>
              </div>

              {filteredSalesSeries.length === 0 ? (
                <div className="h-52 flex items-center justify-center text-xs text-[#718078] bg-[#F8FAF8] rounded-xl border border-[#E8EDE8]">
                  No recorded transactions in the last {salesRange} days.
                </div>
              ) : filteredSalesSeries.length === 1 ? (
                <div className="bg-[#F8FAF8] rounded-xl border border-[#E8EDE8] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-[#718078]">
                        Recorded Sales ({filteredSalesSeries[0].date})
                      </p>
                      <p className="text-2xl font-bold text-[#0F4D2E]">
                        ₹{filteredSalesSeries[0].revenue}
                      </p>
                    </div>
                    <Badge variant="in_stock">
                      {filteredSalesSeries[0].orders} Order(s)
                    </Badge>
                  </div>
                  <p className="text-xs text-[#718078]">
                    Multi-day revenue trend chart will automatically plot once
                    orders span 2 or more days.
                  </p>
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={filteredSalesSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE8" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#718078" }}
                      />
                      <YAxis
                        yAxisId="rev"
                        tick={{ fontSize: 11, fill: "#718078" }}
                        unit="₹"
                      />
                      <YAxis
                        yAxisId="ord"
                        orientation="right"
                        tick={{ fontSize: 11, fill: "#718078" }}
                      />
                      <Tooltip />
                      <Bar
                        yAxisId="ord"
                        dataKey="orders"
                        name="Orders"
                        fill="#EAF5EC"
                        radius={[4, 4, 0, 0]}
                      />
                      <Line
                        yAxisId="rev"
                        type="monotone"
                        dataKey="revenue"
                        name="Revenue (₹)"
                        stroke="#0F4D2E"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: "#0F4D2E" }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Market Intelligence Signature Highlight Card */}
            <div className="bg-[#0F4D2E] text-white rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#FFC20E] uppercase tracking-wider">
                    Market Intelligence
                  </span>
                  {data.marketSnapshot && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/15">
                      {data.marketSnapshot.isVerifiedSource
                        ? "Verified"
                        : "Dev Sample"}
                    </span>
                  )}
                </div>

                {data.marketSnapshot && data.marketSnapshot.available ? (
                  <>
                    <h2 className="text-base font-bold">
                      {data.marketSnapshot.productName} (
                      {data.marketSnapshot.unit})
                    </h2>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="bg-white/10 rounded-xl p-2.5">
                        <p className="text-white/70 text-[10px]">Market Avg</p>
                        <p className="text-lg font-bold">
                          ₹{data.marketSnapshot.marketAverage}
                        </p>
                      </div>
                      <div className="bg-white/10 rounded-xl p-2.5">
                        <p className="text-white/70 text-[10px]">
                          Suggested Range
                        </p>
                        <p className="text-lg font-bold text-[#FFC20E]">
                          ₹{data.marketSnapshot.suggestedMin}–₹
                          {data.marketSnapshot.suggestedMax}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-white/85 flex items-center gap-1.5">
                      {data.marketSnapshot.trendDirection === "DOWN" ? (
                        <TrendingDown className="w-3.5 h-3.5 text-red-300" />
                      ) : (
                        <TrendingUp className="w-3.5 h-3.5 text-[#4CAF50]" />
                      )}
                      7-day trend:{" "}
                      <strong>
                        {data.marketSnapshot.trendPercent > 0 ? "+" : ""}
                        {data.marketSnapshot.trendPercent}%
                      </strong>
                      {data.marketSnapshot.lastUpdated && (
                        <span className="text-white/60">
                          • {formatShortDate(data.marketSnapshot.lastUpdated)}
                        </span>
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="text-lg font-bold leading-snug">
                      Live Mandi Rates & AI Price Assistant
                    </h2>
                    <p className="text-xs text-white/80 leading-relaxed">
                      Compare regional market averages and 7-day price trends
                      before setting your farm-gate prices.
                    </p>
                  </>
                )}
              </div>

              <Link href="/farmer/market-intelligence">
                <Button variant="accent" fullWidth>
                  Open Market Intelligence <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Smart Business Insights */}
          {data.smartInsights.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E8EDE8] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#123F2B] flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[#FFC20E]" />
                FARMORA Business Insights
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {data.smartInsights.map((ins) => (
                  <Link
                    key={ins.id}
                    href={ins.href}
                    className="flex items-center justify-between gap-3 bg-[#F8FAF8] hover:bg-[#EAF5EC]/70 border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-xs transition-colors"
                  >
                    <span className="text-[#123F2B] font-medium">
                      {ins.message}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#0F4D2E] shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Low Stock Alerts + Upcoming Harvest Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Low Stock Alerts */}
            <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#123F2B] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#FFC20E]" />
                  {t("low_stock_alerts")} ({data.metrics.lowStockCount})
                </h2>
                <Link
                  href="/farmer/products"
                  className="text-xs font-semibold text-[#0F4D2E] hover:underline"
                >
                  {t("update_stock")} →
                </Link>
              </div>

              {data.lowStockProducts.length === 0 ? (
                <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl px-4 py-3 text-xs text-[#123F2B] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4CAF50] shrink-0" />
                  <span>{t("well_stocked")}</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.lowStockProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={parseImages(p.imagesJson)[0]}
                          alt={p.name}
                          className="w-9 h-9 rounded-lg object-cover border border-[#E8EDE8] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#123F2B] truncate">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-[#718078]">
                            Min threshold: {p.lowStockThreshold} ({p.unit})
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="warning">
                          {p.stockQty} {p.unit}
                        </Badge>
                        <Link
                          href="/farmer/products"
                          className="text-[11px] font-semibold text-[#0F4D2E] hover:underline"
                        >
                          Update
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Harvest Snapshot */}
            <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#123F2B] flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#4CAF50]" />
                  Upcoming Harvest Snapshot
                </h2>
                <Link
                  href="/farmer/harvest-planner"
                  className="text-xs font-semibold text-[#0F4D2E] hover:underline"
                >
                  View Harvest Calendar →
                </Link>
              </div>

              {data.upcomingHarvests.length === 0 ? (
                <p className="text-xs text-[#718078]">
                  No upcoming harvest plans scheduled.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {data.upcomingHarvests.map((hp) => (
                    <div
                      key={hp.id}
                      className="flex items-center justify-between gap-3 bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#123F2B] truncate">
                          {hp.productName}
                        </p>
                        <p className="text-[11px] text-[#718078]">
                          {formatShortDate(hp.expectedDate)} • {hp.expectedQty}{" "}
                          {hp.unit} • {hp._count.interests} buyer interest(s)
                        </p>
                      </div>
                      <Badge variant="popular">
                        {hp.status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Orders */}
          <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#123F2B]">
                {t("recent_orders")}
              </h2>
              <Link
                href="/farmer/orders"
                className="text-xs font-semibold text-[#0F4D2E] hover:underline"
              >
                View All Orders →
              </Link>
            </div>

            {data.recentOrders.length === 0 ? (
              <p className="text-xs text-[#718078]">No orders received yet.</p>
            ) : (
              <div className="divide-y divide-[#E8EDE8]">
                {data.recentOrders.map((o) => (
                  <div
                    key={o.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-[180px]">
                      <p className="font-semibold text-[#123F2B]">
                        {o.orderNumber}
                      </p>
                      <p className="text-[11px] text-[#718078]">
                        {o.buyerName} (
                        {o.buyerType === "BUSINESS_BUYER"
                          ? "Pazhamudhir"
                          : "Customer"}
                        ) • {formatShortDate(o.createdAt)} • {o.productsCount}{" "}
                        product(s)
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          o.paymentStatus === "PAID" ? "success" : "warning"
                        }
                      >
                        {o.paymentStatus}
                      </Badge>
                      <Badge
                        variant={
                          o.fulfillmentStatus === "DELIVERED"
                            ? "success"
                            : o.fulfillmentStatus === "CANCELLED"
                            ? "out_of_stock"
                            : "popular"
                        }
                      >
                        {o.fulfillmentStatus.replaceAll("_", " ")}
                      </Badge>
                      <span className="font-bold text-[#123F2B] ml-1">
                        ₹{o.farmerAmount}
                      </span>
                      <Link
                        href="/farmer/orders"
                        className="text-[#0F4D2E] font-semibold hover:underline ml-1"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </FarmerShell>
  );
}
