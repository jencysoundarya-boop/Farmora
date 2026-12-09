"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Building2,
  ClipboardList,
  IndianRupee,
  Loader2,
  Package,
  ShieldAlert,
  Tractor,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { MetricCard } from "@/components/ui/MetricCard";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/providers/AuthProvider";
import { formatShortDate } from "@/lib/format";

interface AdminOverview {
  metrics: {
    totalCustomers: number;
    totalFarmers: number;
    totalBusinessBuyers: number;
    totalProducts: number;
    totalOrders: number;
    totalRevenue: number;
    pendingVerifications: number;
    pendingProductsCount: number;
  };
  revenueByCategory: Array<{ name: string; revenue: number }>;
  orders: Array<{
    orderNumber: string;
    buyerType: string;
    total: number;
    paymentStatus: string;
    fulfillmentStatus: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    createdAt: string;
    actor: { name: string; email: string };
  }>;
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "ADMIN") {
      setLoading(false);
      return;
    }
    fetch("/api/admin/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  return (
    <AdminShell>
      {loading ? (
        <div className="py-24 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0F4D2E]" />
        </div>
      ) : !user || user.role !== "ADMIN" ? (
        <div className="bg-white rounded-2xl border border-[#E6E1D3] p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#FFC20E] mx-auto" />
          <h1 className="text-xl font-bold text-[#0F4D2E]">
            Admin Access Required
          </h1>
          <p className="text-sm text-[#5C6B61]">
            Sign in with an Admin account (e.g. demo <strong>admin@farmora.in</strong>)
            to manage platform operations.
          </p>
          <Link href="/login?redirect=/admin">
            <Button>Sign In as Admin</Button>
          </Link>
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0F4D2E]">
                Platform Overview
              </h1>
              <p className="text-xs sm:text-sm text-[#5C6B61]">
                Real-time telemetry across Customers, Farmers, and Pazhamudhir
                Retailers
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const rows = [
                    ["OrderNumber", "BuyerType", "Total", "Payment", "Status", "Date"],
                    ...(data.orders || []).map((o) => [
                      o.orderNumber,
                      o.buyerType,
                      String(o.total),
                      o.paymentStatus,
                      o.fulfillmentStatus,
                      o.createdAt,
                    ]),
                  ];
                  const csv = rows.map((r) => r.join(",")).join("\n");
                  const blob = new Blob([csv], { type: "text/csv" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "farmora-orders-report.csv";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Export CSV Report
              </Button>
              {data.metrics.pendingVerifications > 0 && (
                <Link href="/admin/users">
                  <Button variant="accent" size="sm">
                    {data.metrics.pendingVerifications} Pending Farmer Verification(s)
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Revenue"
              value={`₹${data.metrics.totalRevenue.toFixed(0)}`}
              subtitle={`${data.metrics.totalOrders} total orders`}
              icon={<IndianRupee className="w-5 h-5" />}
            />
            <MetricCard
              title="Customers"
              value={data.metrics.totalCustomers}
              subtitle={`${data.metrics.totalBusinessBuyers} Pazhamudhir B2B`}
              icon={<Users className="w-5 h-5" />}
              accent="yellow"
            />
            <MetricCard
              title="Farmers"
              value={data.metrics.totalFarmers}
              subtitle={`${data.metrics.pendingVerifications} pending KYC`}
              icon={<Tractor className="w-5 h-5" />}
            />
            <MetricCard
              title="Catalog Products"
              value={data.metrics.totalProducts}
              subtitle={`${data.metrics.pendingProductsCount} pending approval`}
              icon={<Package className="w-5 h-5" />}
              accent="earth"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue by Category Chart */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0F4D2E]">
                  Category Revenue Breakdown (₹)
                </h2>
                <Building2 className="w-4 h-4 text-[#4CAF50]" />
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.revenueByCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE9DC" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="revenue"
                      name="Revenue (₹)"
                      fill="#0F4D2E"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Audit Trail */}
            <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-4">
              <h2 className="text-base font-bold text-[#0F4D2E] flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#4CAF50]" />
                Platform Audit Log
              </h2>
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {data.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="text-xs bg-[#FFFDF7] border border-[#E6E1D3] rounded-xl p-3"
                  >
                    <p className="font-semibold text-[#0F4D2E]">{log.action}</p>
                    <p className="text-[#5C6B61] mt-0.5">
                      {log.actor.name} • {log.entityType}
                    </p>
                    <p className="text-[10px] text-[#5C6B61] mt-0.5">
                      {formatShortDate(log.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
