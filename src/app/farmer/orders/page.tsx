"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Download,
  IndianRupee,
  Search,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Badge } from "@/components/ui/Badge";
import { MetricCard } from "@/components/ui/MetricCard";
import { Button } from "@/components/ui/Button";
import { OrderStatusSteps } from "@/components/ui/OrderStatusSteps";
import { EmptyState } from "@/components/ui/EmptyState";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatShortDate } from "@/lib/format";

interface FarmerOrder {
  id: string;
  orderNumber: string;
  fulfillmentStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  deliverySlot: string;
  createdAt: string;
  buyer: { name: string; role: string };
  address?: {
    fullName: string;
    line1: string;
    city: string;
    pincode: string;
    phone: string;
  } | null;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    quantity: number;
    unitSnapshot: string;
    unitPriceSnapshot: number;
    lineTotal: number;
  }>;
}

const NEXT_STATUS: Record<string, { label: string; next: string } | undefined> = {
  PLACED: { label: "Accept Order", next: "ACCEPTED" },
  ACCEPTED: { label: "Start Processing", next: "PROCESSING" },
  PROCESSING: { label: "Ready for Dispatch", next: "READY_FOR_DISPATCH" },
  READY_FOR_DISPATCH: { label: "Mark Dispatched", next: "OUT_FOR_DELIVERY" },
  OUT_FOR_DELIVERY: { label: "Mark Delivered", next: "DELIVERED" },
};

const TABS = [
  { id: "ALL", label: "All Orders" },
  { id: "NEW", label: "New Orders" },
  { id: "PROCESSING", label: "Processing" },
  { id: "READY", label: "Ready for Dispatch" },
  { id: "DELIVERED", label: "Delivered" },
  { id: "CANCELLED", label: "Cancelled" },
];

export default function FarmerOrdersPage() {
  const { t } = useLanguage();
  const [orders, setOrders] = useState<FarmerOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [buyerFilter, setBuyerFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadOrders = () => {
    setLoading(true);
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const earnings = useMemo(() => {
    const nonCancelled = orders.filter(
      (o) => o.fulfillmentStatus !== "CANCELLED"
    );
    const totalEarnings = nonCancelled.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + i.lineTotal, 0),
      0
    );
    const settled = nonCancelled
      .filter(
        (o) =>
          o.fulfillmentStatus === "DELIVERED" && o.paymentStatus === "PAID"
      )
      .reduce(
        (sum, o) => sum + o.items.reduce((s, i) => s + i.lineTotal, 0),
        0
      );
    const pendingPayout = nonCancelled
      .filter((o) => o.fulfillmentStatus !== "DELIVERED")
      .reduce(
        (sum, o) => sum + o.items.reduce((s, i) => s + i.lineTotal, 0),
        0
      );
    const completedCount = orders.filter(
      (o) => o.fulfillmentStatus === "DELIVERED"
    ).length;

    const now = new Date();
    const thisMonthSales = nonCancelled
      .filter((o) => {
        const d = new Date(o.createdAt);
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      })
      .reduce(
        (sum, o) => sum + o.items.reduce((s, i) => s + i.lineTotal, 0),
        0
      );

    return {
      totalEarnings,
      settled,
      pendingPayout,
      completedCount,
      thisMonthSales,
    };
  }, [orders]);

  const tabCounts = useMemo(() => {
    return {
      ALL: orders.length,
      NEW: orders.filter((o) => o.fulfillmentStatus === "PLACED").length,
      PROCESSING: orders.filter((o) =>
        ["ACCEPTED", "PROCESSING"].includes(o.fulfillmentStatus)
      ).length,
      READY: orders.filter((o) =>
        ["READY_FOR_DISPATCH", "OUT_FOR_DELIVERY"].includes(o.fulfillmentStatus)
      ).length,
      DELIVERED: orders.filter((o) => o.fulfillmentStatus === "DELIVERED")
        .length,
      CANCELLED: orders.filter((o) => o.fulfillmentStatus === "CANCELLED")
        .length,
    } as Record<string, number>;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (activeTab === "NEW" && o.fulfillmentStatus !== "PLACED") return false;
      if (
        activeTab === "PROCESSING" &&
        !["ACCEPTED", "PROCESSING"].includes(o.fulfillmentStatus)
      )
        return false;
      if (
        activeTab === "READY" &&
        !["READY_FOR_DISPATCH", "OUT_FOR_DELIVERY"].includes(
          o.fulfillmentStatus
        )
      )
        return false;
      if (activeTab === "DELIVERED" && o.fulfillmentStatus !== "DELIVERED")
        return false;
      if (activeTab === "CANCELLED" && o.fulfillmentStatus !== "CANCELLED")
        return false;

      if (buyerFilter !== "all" && o.buyer.role !== buyerFilter) return false;
      if (paymentFilter !== "all" && o.paymentStatus !== paymentFilter)
        return false;

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !o.orderNumber.toLowerCase().includes(q) &&
          !o.buyer.name.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [orders, activeTab, buyerFilter, paymentFilter, search]);

  const updateStatus = async (orderId: string, nextStatus: string) => {
    if (
      nextStatus === "CANCELLED" &&
      !window.confirm("Reject this order? The buyer will be notified.")
    ) {
      return;
    }
    await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fulfillmentStatus: nextStatus }),
    });
    loadOrders();
  };

  const exportCsv = () => {
    const rows = [
      ["OrderNumber", "Buyer", "Role", "Date", "Amount", "Payment", "Status"],
      ...orders.map((o) => {
        const amt = o.items.reduce((s, i) => s + i.lineTotal, 0);
        return [
          o.orderNumber,
          o.buyer.name,
          o.buyer.role,
          o.createdAt,
          String(amt),
          o.paymentStatus,
          o.fulfillmentStatus,
        ];
      }),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "farmora-farmer-earnings.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <FarmerShell>
      <div className="space-y-6">
        {/* A. Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E8EDE8]">
          <div>
            <h1 className="text-2xl font-bold text-[#123F2B]">
              {t("orders_earnings")}
            </h1>
            <p className="text-xs sm:text-sm text-[#718078] mt-1">
              Manage incoming orders, fulfill deliveries and monitor earnings
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="w-4 h-4" /> Export Earnings CSV
          </Button>
        </div>

        {/* B. 4 Earnings KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title={t("total_earnings")}
            value={`₹${earnings.totalEarnings.toFixed(0)}`}
            subtitle={`Settled: ₹${earnings.settled.toFixed(0)}`}
            icon={<IndianRupee className="w-5 h-5" />}
          />
          <MetricCard
            title={t("pending_payout")}
            value={`₹${earnings.pendingPayout.toFixed(0)}`}
            subtitle="Awaiting delivery completion"
            icon={<Wallet className="w-5 h-5" />}
            accent="yellow"
          />
          <MetricCard
            title={t("completed_orders")}
            value={earnings.completedCount}
            icon={<CheckCircle2 className="w-5 h-5" />}
          />
          <MetricCard
            title={t("this_month_sales")}
            value={`₹${earnings.thisMonthSales.toFixed(0)}`}
            icon={<TrendingUp className="w-5 h-5" />}
            accent="earth"
          />
        </div>

        {/* C. Order Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E8EDE8] pb-3">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? "bg-[#EAF5EC] text-[#0F4D2E]"
                    : "bg-white text-[#718078] hover:bg-[#F5F8F4]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-white border border-[#E8EDE8] text-[10px] text-[#123F2B]">
                  {tabCounts[tab.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* D. Search & Filters */}
        <div className="bg-white rounded-2xl border border-[#E8EDE8] p-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl px-3 py-2 flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#718078] mr-2 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order ID or Buyer name..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-[#718078] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={buyerFilter}
            onChange={(e) => setBuyerFilter(e.target.value)}
            className="border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs bg-white"
          >
            <option value="all">All Buyer Types</option>
            <option value="CUSTOMER">Household Customer</option>
            <option value="BUSINESS_BUYER">Pazhamudhir B2B</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs bg-white"
          >
            <option value="all">All Payment Statuses</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
          </select>
        </div>

        {/* E & F. Compact Orders Table with Expandable Details */}
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-[#F5F8F4] rounded-xl" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="w-7 h-7" />}
            title="No matching orders"
            description="Orders placed by customers and Pazhamudhir buyers will appear here."
          />
        ) : (
          <div className="bg-white rounded-2xl border border-[#E8EDE8] overflow-hidden divide-y divide-[#E8EDE8]">
            {filteredOrders.map((order) => {
              const farmerTotal = order.items.reduce(
                (s, i) => s + i.lineTotal,
                0
              );
              const totalQty = order.items.reduce((s, i) => s + i.quantity, 0);
              const expanded = expandedId === order.id;
              const action = NEXT_STATUS[order.fulfillmentStatus];

              return (
                <div key={order.id} className="bg-white">
                  <div
                    onClick={() =>
                      setExpandedId(expanded ? null : order.id)
                    }
                    className="px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F8FAF8] cursor-pointer transition-colors"
                  >
                    <div className="min-w-[180px]">
                      <p className="text-sm font-bold text-[#123F2B]">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-[#718078]">
                        {order.buyer.name} •{" "}
                        {order.buyer.role === "BUSINESS_BUYER"
                          ? "Pazhamudhir B2B"
                          : "Customer"}
                      </p>
                    </div>

                    <div className="text-xs text-[#718078]">
                      <p>{formatShortDate(order.createdAt)}</p>
                      <p>{order.deliverySlot}</p>
                    </div>

                    <div className="text-xs text-[#123F2B]">
                      <p className="font-semibold">
                        {order.items.length} item(s) • {totalQty} qty
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          order.paymentStatus === "PAID" ? "success" : "warning"
                        }
                      >
                        {order.paymentStatus}
                      </Badge>
                      <Badge
                        variant={
                          order.fulfillmentStatus === "DELIVERED"
                            ? "success"
                            : order.fulfillmentStatus === "CANCELLED"
                            ? "out_of_stock"
                            : "popular"
                        }
                      >
                        {order.fulfillmentStatus.replaceAll("_", " ")}
                      </Badge>
                      <span className="font-bold text-[#123F2B] ml-2">
                        ₹{farmerTotal}
                      </span>
                      {expanded ? (
                        <ChevronUp className="w-4 h-4 text-[#718078]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#718078]" />
                      )}
                    </div>
                  </div>

                  {/* Expandable Order Details */}
                  {expanded && (
                    <div className="px-5 pb-5 pt-2 bg-[#F8FAF8] border-t border-[#E8EDE8] space-y-4">
                      <OrderStatusSteps status={order.fulfillmentStatus} />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="bg-white border border-[#E8EDE8] rounded-xl p-4 space-y-2">
                          <p className="font-bold text-[#123F2B]">
                            Items & Price Breakdown
                          </p>
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex justify-between text-[#718078]"
                            >
                              <span>
                                {item.productNameSnapshot} × {item.quantity} (
                                {item.unitSnapshot} @ ₹{item.unitPriceSnapshot})
                              </span>
                              <span className="font-semibold text-[#123F2B]">
                                ₹{item.lineTotal}
                              </span>
                            </div>
                          ))}
                          <div className="border-t border-[#E8EDE8] pt-2 flex justify-between font-bold text-[#123F2B]">
                            <span>Net Farmer Earnings</span>
                            <span>₹{farmerTotal}</span>
                          </div>
                        </div>

                        <div className="bg-white border border-[#E8EDE8] rounded-xl p-4 space-y-1.5">
                          <p className="font-bold text-[#123F2B]">
                            Delivery & Payment Details
                          </p>
                          <p className="text-[#718078]">
                            Method: {order.paymentMethod} ({order.paymentStatus})
                          </p>
                          {order.address && (
                            <p className="text-[#718078]">
                              Address: {order.address.fullName},{" "}
                              {order.address.line1}, {order.address.city} -{" "}
                              {order.address.pincode}
                            </p>
                          )}
                        </div>
                      </div>

                      {order.fulfillmentStatus === "PLACED" ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => updateStatus(order.id, "CANCELLED")}
                          >
                            Reject Order
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => updateStatus(order.id, "ACCEPTED")}
                          >
                            Accept Order
                          </Button>
                        </div>
                      ) : action ? (
                        <div className="flex justify-end">
                          <Button
                            size="sm"
                            onClick={() => updateStatus(order.id, action.next)}
                          >
                            {action.label}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </FarmerShell>
  );
}
