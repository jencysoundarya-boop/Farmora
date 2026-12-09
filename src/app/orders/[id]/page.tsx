"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, MapPin, Receipt, Truck } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { OrderStatusSteps } from "@/components/ui/OrderStatusSteps";
import { Badge } from "@/components/ui/Badge";
import { formatShortDate } from "@/lib/format";

interface OrderDetail {
  id: string;
  orderNumber: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  deliverySlot: string;
  notes?: string | null;
  createdAt: string;
  address?: {
    fullName: string;
    phone: string;
    line1: string;
    city: string;
    pincode: string;
  } | null;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    unitSnapshot: string;
    unitPriceSnapshot: number;
    quantity: number;
    lineTotal: number;
    farmer: { farmName: string; district: string };
  }>;
  payment?: { transactionRef: string; provider: string; status: string } | null;
  delivery?: { trackingNotes?: string | null; scheduledDate: string } | null;
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => (r.ok ? r.json() : { order: null }))
      .then((d) => setOrder(d.order || null))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F4D2E] hover:underline mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> All Orders
        </Link>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0F4D2E]" />
          </div>
        ) : !order ? (
          <div className="py-20 text-center text-[#5C6B61]">
            Order not found or you do not have access.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-medium text-[#4CAF50] uppercase tracking-wider">
                    Order Tracking
                  </span>
                  <h1 className="text-2xl font-bold text-[#0F4D2E]">
                    {order.orderNumber}
                  </h1>
                  <p className="text-xs text-[#5C6B61]">
                    Placed on {formatShortDate(order.createdAt)} • Slot:{" "}
                    {order.deliverySlot}
                  </p>
                </div>
                <Badge
                  variant={
                    order.paymentStatus === "PAID" ? "success" : "warning"
                  }
                >
                  Payment: {order.paymentStatus} ({order.paymentMethod})
                </Badge>
              </div>

              <OrderStatusSteps status={order.fulfillmentStatus} />

              {order.delivery?.trackingNotes && (
                <div className="flex items-center gap-2 text-xs text-[#0F4D2E] bg-[#FFF8E6] px-4 py-2.5 rounded-xl">
                  <Truck className="w-4 h-4 text-[#4CAF50]" />
                  <span>{order.delivery.trackingNotes}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0F4D2E] flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#4CAF50]" />
                  Items Ordered
                </h2>
                <div className="divide-y divide-[#F2EFE4]">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#16241B]">
                          {item.productNameSnapshot}
                        </p>
                        <p className="text-xs text-[#5C6B61]">
                          {item.farmer.farmName} • ₹{item.unitPriceSnapshot} /{" "}
                          {item.unitSnapshot} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-bold text-[#0F4D2E]">
                        ₹{item.lineTotal}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {order.address && (
                  <div className="bg-white rounded-2xl border border-[#E6E1D3] p-5 space-y-1.5">
                    <h3 className="text-sm font-bold text-[#0F4D2E] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#4CAF50]" />
                      Delivery Address
                    </h3>
                    <p className="text-xs font-semibold">
                      {order.address.fullName}
                    </p>
                    <p className="text-xs text-[#5C6B61]">
                      {order.address.line1}, {order.address.city} -{" "}
                      {order.address.pincode}
                    </p>
                    <p className="text-xs text-[#5C6B61]">
                      {order.address.phone}
                    </p>
                  </div>
                )}

                <div className="bg-white rounded-2xl border border-[#E6E1D3] p-5 space-y-2 text-sm">
                  <div className="flex justify-between text-[#5C6B61]">
                    <span>Subtotal</span>
                    <span>₹{order.subtotal}</span>
                  </div>
                  <div className="flex justify-between text-[#5C6B61]">
                    <span>Delivery</span>
                    <span>
                      {order.deliveryFee === 0 ? "FREE" : `₹${order.deliveryFee}`}
                    </span>
                  </div>
                  <div className="border-t border-[#E6E1D3] pt-2 flex justify-between font-bold text-[#0F4D2E]">
                    <span>Total Paid</span>
                    <span>₹{order.total}</span>
                  </div>
                  {order.payment?.transactionRef && (
                    <p className="text-[11px] text-[#5C6B61] pt-1">
                      Ref: {order.payment.transactionRef}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
