"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { formatShortDate } from "@/lib/format";

interface AdminOrder {
  id: string;
  orderNumber: string;
  buyerType: string;
  total: number;
  paymentStatus: string;
  fulfillmentStatus: string;
  createdAt: string;
  buyer: { name: string; email: string };
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = () => {
    setLoading(true);
    fetch("/api/admin/overview")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (id: string, fulfillmentStatus: string) => {
    await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fulfillmentStatus }),
    });
    loadOrders();
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0F4D2E]">
            Order Management
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6B61]">
            Monitor retail and Pazhamudhir bulk orders across the platform
          </p>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0F4D2E]" />
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E6E1D3] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FFF8E6] text-[#0F4D2E] text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Fulfillment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EFE4]">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0F4D2E]">
                        {o.orderNumber}
                      </p>
                      <p className="text-[11px] text-[#5C6B61]">
                        {formatShortDate(o.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">{o.buyer.name}</p>
                      <p className="text-[#5C6B61]">{o.buyerType}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#0F4D2E]">
                      ₹{o.total}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          o.paymentStatus === "PAID" ? "success" : "warning"
                        }
                      >
                        {o.paymentStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={o.fulfillmentStatus}
                        onChange={(e) => updateStatus(o.id, e.target.value)}
                        className="border border-[#E6E1D3] rounded-xl px-2.5 py-1.5 text-xs bg-white"
                      >
                        {[
                          "PLACED",
                          "ACCEPTED",
                          "PROCESSING",
                          "READY_FOR_DISPATCH",
                          "OUT_FOR_DELIVERY",
                          "DELIVERED",
                          "CANCELLED",
                        ].map((s) => (
                          <option key={s} value={s}>
                            {s.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
