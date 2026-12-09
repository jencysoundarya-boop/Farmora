"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Handshake,
  MessageSquare,
  Send,
  XCircle,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MetricCard } from "@/components/ui/MetricCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatShortDate } from "@/lib/format";

interface BuyerOffer {
  id: string;
  offerNumber: string;
  buyerName: string;
  productName: string;
  unit: string;
  requestedQty: number;
  offeredPricePerUnit: number;
  totalValue: number;
  requiredDeliveryDate: string;
  deliveryLocation: string;
  expiresAt: string;
  status: string;
  convertedOrderId?: string | null;
  messages: Array<{
    id: string;
    senderName: string;
    senderRole: string;
    message: string;
    proposedPrice?: number | null;
    proposedQty?: number | null;
    createdAt: string;
  }>;
}

export default function FarmerOffersPage() {
  const { t } = useLanguage();
  const [offers, setOffers] = useState<BuyerOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [counterOfferId, setCounterOfferId] = useState<string | null>(null);
  const [counterPrice, setCounterPrice] = useState("");
  const [counterQty, setCounterQty] = useState("");
  const [counterMsg, setCounterMsg] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const loadOffers = () => {
    setLoading(true);
    fetch("/api/farmer/offers")
      .then((r) => (r.ok ? r.json() : { offers: [] }))
      .then((d) => setOffers(d.offers || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const handleAction = async (
    offerId: string,
    action: "ACCEPT" | "REJECT" | "COUNTER" | "REQUEST_INFO",
    payload?: Record<string, unknown>
  ) => {
    setError("");
    if (
      action === "REJECT" &&
      !window.confirm("Reject this buyer offer? The buyer will be notified.")
    ) {
      return;
    }
    const res = await fetch("/api/farmer/offers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ offerId, action, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to process offer");
      return;
    }
    setCounterOfferId(null);
    setCounterMsg("");
    showToast(
      action === "ACCEPT"
        ? `Offer accepted & converted to Order ${data.order?.orderNumber || ""}!`
        : action === "COUNTER"
        ? "Counter-offer sent to buyer."
        : "Offer updated."
    );
    loadOffers();
  };

  const counts = useMemo(() => {
    return {
      newOffers: offers.filter((o) => o.status === "NEW").length,
      pending: offers.filter((o) =>
        ["COUNTERED_BY_FARMER", "COUNTERED_BY_BUYER"].includes(o.status)
      ).length,
      accepted: offers.filter((o) =>
        ["ACCEPTED", "CONVERTED"].includes(o.status)
      ).length,
      rejected: offers.filter((o) => o.status === "REJECTED").length,
    };
  }, [offers]);

  return (
    <FarmerShell>
      <div className="space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#0F4D2E] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FFC20E]" />
            {toast}
          </div>
        )}

        <div className="pb-5 border-b border-[#E8EDE8]">
          <h1 className="text-2xl font-bold text-[#123F2B]">
            {t("buyer_offers")} & B2B Negotiation
          </h1>
          <p className="text-xs sm:text-sm text-[#718078] mt-1">
            Review bulk offers from Pazhamudhir shops, counter-offer, and
            convert agreed deals into confirmed orders
          </p>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="New Offers"
            value={counts.newOffers}
            icon={<Handshake className="w-5 h-5" />}
            accent="yellow"
          />
          <MetricCard
            title="Pending Responses"
            value={counts.pending}
            icon={<Clock className="w-5 h-5" />}
          />
          <MetricCard
            title="Accepted / Orders"
            value={counts.accepted}
            icon={<CheckCircle2 className="w-5 h-5" />}
          />
          <MetricCard
            title="Rejected"
            value={counts.rejected}
            icon={<XCircle className="w-5 h-5" />}
            accent="earth"
          />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 bg-[#F5F8F4] rounded-2xl" />
            ))}
          </div>
        ) : offers.length === 0 ? (
          <EmptyState
            icon={<Handshake className="w-7 h-7" />}
            title="No buyer offers yet"
            description="When Pazhamudhir shops or bulk buyers submit custom price offers, they will appear here for negotiation."
          />
        ) : (
          <div className="space-y-5">
            {offers.map((offer) => {
              const canRespond = [
                "NEW",
                "COUNTERED_BY_BUYER",
              ].includes(offer.status);

              return (
                <div
                  key={offer.id}
                  className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#0F4D2E] bg-[#EAF5EC] px-2.5 py-0.5 rounded-lg">
                          {offer.offerNumber}
                        </span>
                        <h3 className="text-base font-bold text-[#123F2B]">
                          {offer.buyerName}
                        </h3>
                        <Badge
                          variant={
                            offer.status === "CONVERTED"
                              ? "success"
                              : offer.status === "REJECTED"
                              ? "out_of_stock"
                              : "popular"
                          }
                        >
                          {offer.status.replaceAll("_", " ")}
                        </Badge>
                      </div>
                      <p className="text-sm font-semibold text-[#123F2B] mt-2">
                        {offer.productName} • {offer.requestedQty} {offer.unit}{" "}
                        @ ₹{offer.offeredPricePerUnit}/{offer.unit}
                      </p>
                      <p className="text-xs text-[#718078] mt-0.5">
                        Delivery: {formatShortDate(offer.requiredDeliveryDate)}{" "}
                        to {offer.deliveryLocation} • Expires:{" "}
                        {formatShortDate(offer.expiresAt)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-[#718078]">Total Offer Value</p>
                      <p className="text-2xl font-bold text-[#0F4D2E]">
                        ₹{offer.totalValue}
                      </p>
                    </div>
                  </div>

                  {/* Negotiation History Thread */}
                  <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl p-4 space-y-2.5">
                    <p className="text-xs font-bold text-[#123F2B] flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-[#4CAF50]" />
                      Negotiation History
                    </p>
                    {offer.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`text-xs p-3 rounded-xl border ${
                          m.senderRole === "FARMER"
                            ? "bg-[#EAF5EC]/70 border-[#4CAF50]/30 ml-6"
                            : "bg-white border-[#E8EDE8] mr-6"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#718078]">
                          <span className="font-semibold text-[#123F2B]">
                            {m.senderName} ({m.senderRole})
                          </span>
                          <span>{formatShortDate(m.createdAt)}</span>
                        </div>
                        <p className="text-[#123F2B] mt-1">{m.message}</p>
                      </div>
                    ))}
                  </div>

                  {/* Counter-Offer Form */}
                  {counterOfferId === offer.id && (
                    <div className="bg-[#FFF8E6]/60 border border-[#E8EDE8] rounded-xl p-4 space-y-3">
                      <p className="text-xs font-bold text-[#123F2B]">
                        Send Counter-Offer
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="number"
                          min={1}
                          placeholder="Revised Price (₹)"
                          value={counterPrice}
                          onChange={(e) => setCounterPrice(e.target.value)}
                          className="bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs"
                        />
                        <input
                          type="number"
                          min={1}
                          placeholder="Revised Qty"
                          value={counterQty}
                          onChange={(e) => setCounterQty(e.target.value)}
                          className="bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Message to buyer..."
                          value={counterMsg}
                          onChange={(e) => setCounterMsg(e.target.value)}
                          className="bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setCounterOfferId(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            handleAction(offer.id, "COUNTER", {
                              proposedPrice: Number(counterPrice),
                              proposedQty: Number(counterQty),
                              message: counterMsg,
                            })
                          }
                        >
                          <Send className="w-3.5 h-3.5" /> Send Counter-Offer
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Farmer Actions */}
                  {canRespond && (
                    <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#E8EDE8]">
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleAction(offer.id, "REJECT")}
                      >
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setCounterOfferId(offer.id);
                          setCounterPrice(String(offer.offeredPricePerUnit));
                          setCounterQty(String(offer.requestedQty));
                        }}
                      >
                        Counter Offer
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleAction(offer.id, "ACCEPT")}
                      >
                        Accept & Convert to Order
                      </Button>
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
