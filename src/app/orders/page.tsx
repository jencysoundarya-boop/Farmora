"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList, Loader2 } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { formatShortDate } from "@/lib/format";

interface OrderSummary {
  id: string;
  orderNumber: string;
  total: number;
  paymentStatus: string;
  fulfillmentStatus: string;
  createdAt: string;
  items: Array<{ id: string; productNameSnapshot: string; quantity: number }>;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F4D2E] mb-6">
          My Orders & Tracking
        </h1>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0F4D2E]" />
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="w-7 h-7" />}
            title="No orders yet"
            description="Sign in or place your first order from local farms to track deliveries here."
            action={
              <Link href="/shop">
                <Button>Start Shopping</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block bg-white rounded-2xl border border-[#E6E1D3] p-5 hover:border-[#4CAF50] transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0F4D2E]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#5C6B61]">
                      Placed on {formatShortDate(order.createdAt)} •{" "}
                      {order.items.length} item(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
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
                    <span className="text-base font-bold text-[#0F4D2E]">
                      ₹{order.total}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#5C6B61]" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
