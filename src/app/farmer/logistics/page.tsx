"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MetricCard } from "@/components/ui/MetricCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatShortDate } from "@/lib/format";

interface VehicleOption {
  type: string;
  label: string;
  maxKg: number;
  ratePerKm: number;
  baseFare: number;
  available: boolean;
}

interface LogisticsBooking {
  id: string;
  bookingNumber: string;
  pickupLocation: string;
  deliveryLocation: string;
  productSummary: string;
  quantity: number;
  weightKg: number;
  packagingType: string;
  pickupDate: string;
  preferredTime: string;
  vehicleType: string;
  estimatedDistanceKm: number;
  estimatedCost: number;
  providerName: string;
  status: string;
  receiverName?: string | null;
  deliveredAt?: string | null;
}

const TIMELINE_STEPS = [
  "BOOKING_REQUESTED",
  "CONFIRMED",
  "VEHICLE_ASSIGNED",
  "PICKUP_COMPLETED",
  "IN_TRANSIT",
  "DELIVERED",
];

const NEXT_BOOKING_STATUS: Record<string, { label: string; next: string } | undefined> = {
  BOOKING_REQUESTED: { label: "Confirm Booking", next: "CONFIRMED" },
  CONFIRMED: { label: "Assign Vehicle", next: "VEHICLE_ASSIGNED" },
  VEHICLE_ASSIGNED: { label: "Mark Picked Up", next: "PICKUP_COMPLETED" },
  PICKUP_COMPLETED: { label: "Mark In Transit", next: "IN_TRANSIT" },
  IN_TRANSIT: { label: "Confirm Delivery", next: "DELIVERED" },
};

export default function LogisticsPage() {
  const { t } = useLanguage();
  const [bookings, setBookings] = useState<LogisticsBooking[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [form, setForm] = useState({
    pickupLocation: "Siva Farms, Kinathukadavu, Pollachi",
    deliveryLocation: "Peelamedu Hub, Coimbatore",
    productSummary: "Fresh Vegetables Crate",
    quantity: "30",
    weightKg: "30",
    packagingType: "Ventilated Crates",
    pickupDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    preferredTime: "Early Morning (5 AM - 7 AM)",
    vehicleType: "MINI_GOODS",
    estimatedDistanceKm: "25",
    specialInstructions: "",
  });

  const loadData = () => {
    setLoading(true);
    fetch("/api/farmer/logistics")
      .then((r) => (r.ok ? r.json() : { bookings: [], vehicles: [] }))
      .then((d) => {
        setBookings(d.bookings || []);
        setVehicles(d.vehicles || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const selectedVehicle = vehicles.find((v) => v.type === form.vehicleType);
  const previewCost = selectedVehicle
    ? Math.round(
        selectedVehicle.baseFare +
          Number(form.estimatedDistanceKm || 0) * selectedVehicle.ratePerKm
      )
    : 0;

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const res = await fetch("/api/farmer/logistics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        quantity: Number(form.quantity),
        weightKg: Number(form.weightKg),
        estimatedDistanceKm: Number(form.estimatedDistanceKm),
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "Failed to book transport");
      return;
    }
    setShowForm(false);
    showToast(`Transport booking ${data.booking.bookingNumber} requested!`);
    loadData();
  };

  const updateStatus = async (id: string, status: string) => {
    let receiverName: string | undefined;
    if (status === "DELIVERED") {
      receiverName =
        window.prompt("Enter receiver name for delivery confirmation:") ||
        "Store Receiver";
    }
    if (
      status === "CANCELLED" &&
      !window.confirm("Cancel this pickup booking?")
    ) {
      return;
    }
    await fetch("/api/farmer/logistics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, receiverName }),
    });
    showToast(`Booking updated to ${status.replaceAll("_", " ")}.`);
    loadData();
  };

  const counts = useMemo(() => {
    return {
      pending: bookings.filter((b) => b.status === "BOOKING_REQUESTED").length,
      scheduled: bookings.filter((b) =>
        ["CONFIRMED", "VEHICLE_ASSIGNED"].includes(b.status)
      ).length,
      inTransit: bookings.filter((b) =>
        ["PICKUP_COMPLETED", "IN_TRANSIT"].includes(b.status)
      ).length,
      delivered: bookings.filter((b) => b.status === "DELIVERED").length,
    };
  }, [bookings]);

  return (
    <FarmerShell>
      <div className="space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#0F4D2E] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FFC20E]" />
            {toast}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E8EDE8]">
          <div>
            <h1 className="text-2xl font-bold text-[#123F2B]">
              Smart {t("logistics_pickup")}
            </h1>
            <p className="text-xs sm:text-sm text-[#718078] mt-1">
              Book farm pickups, compare vehicle capacities, and track delivery
              confirmations
            </p>
          </div>
          <Button onClick={() => setShowForm((s) => !s)}>
            <Plus className="w-4 h-4" /> Request Transport
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Pending Pickup"
            value={counts.pending}
            icon={<Clock className="w-5 h-5" />}
            accent="yellow"
          />
          <MetricCard
            title="Scheduled"
            value={counts.scheduled}
            icon={<Truck className="w-5 h-5" />}
          />
          <MetricCard
            title="In Transit"
            value={counts.inTransit}
            icon={<MapPin className="w-5 h-5" />}
          />
          <MetricCard
            title="Delivered"
            value={counts.delivered}
            icon={<CheckCircle2 className="w-5 h-5" />}
          />
        </div>

        {/* Request Transport Form */}
        {showForm && (
          <form
            onSubmit={handleBook}
            className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E8EDE8] pb-3">
              <h2 className="text-base font-bold text-[#123F2B]">
                Book Farm Pickup Transport
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-[#718078] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-2.5 rounded-xl">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="Pickup Location"
                value={form.pickupLocation}
                onChange={(e) =>
                  setForm({ ...form, pickupLocation: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Delivery Location"
                value={form.deliveryLocation}
                onChange={(e) =>
                  setForm({ ...form, deliveryLocation: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <input
                type="text"
                required
                placeholder="Product Summary"
                value={form.productSummary}
                onChange={(e) =>
                  setForm({ ...form, productSummary: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Weight (kg)"
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Est. Distance (km)"
                value={form.estimatedDistanceKm}
                onChange={(e) =>
                  setForm({ ...form, estimatedDistanceKm: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="date"
                required
                value={form.pickupDate}
                onChange={(e) =>
                  setForm({ ...form, pickupDate: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select
                value={form.vehicleType}
                onChange={(e) =>
                  setForm({ ...form, vehicleType: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm bg-white"
              >
                {vehicles.map((v) => (
                  <option
                    key={v.type}
                    value={v.type}
                    disabled={!v.available}
                  >
                    {v.label} (Max {v.maxKg} kg)
                    {!v.available ? " — Unavailable" : ""}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Packaging Type (e.g. Ventilated Crates)"
                value={form.packagingType}
                onChange={(e) =>
                  setForm({ ...form, packagingType: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-[#123F2B]">
                  Estimated Transport Cost: ₹{previewCost}
                </p>
                <p className="text-[#718078]">
                  Manual booking estimate (external fleet API not connected)
                </p>
              </div>
              <Button type="submit" loading={saving}>
                Confirm Pickup Request
              </Button>
            </div>
          </form>
        )}

        {/* Bookings List */}
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 bg-[#F5F8F4] rounded-2xl" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={<Truck className="w-7 h-7" />}
            title="No transport bookings yet"
            description="Request a farm pickup vehicle to dispatch your retail or Pazhamudhir orders."
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => {
              const stepIdx = TIMELINE_STEPS.indexOf(b.status);
              const nextAction = NEXT_BOOKING_STATUS[b.status];

              return (
                <div
                  key={b.id}
                  className="bg-white rounded-2xl border border-[#E8EDE8] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#0F4D2E] bg-[#EAF5EC] px-2.5 py-0.5 rounded-lg">
                          {b.bookingNumber}
                        </span>
                        <Badge
                          variant={
                            b.status === "DELIVERED"
                              ? "success"
                              : b.status === "CANCELLED"
                              ? "out_of_stock"
                              : "popular"
                          }
                        >
                          {b.status.replaceAll("_", " ")}
                        </Badge>
                      </div>
                      <p className="text-sm font-bold text-[#123F2B] mt-2">
                        {b.productSummary} • {b.weightKg} kg ({b.packagingType})
                      </p>
                      <p className="text-xs text-[#718078] mt-0.5">
                        {b.pickupLocation} → {b.deliveryLocation} •{" "}
                        {formatShortDate(b.pickupDate)} ({b.preferredTime})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-[#718078]">{b.providerName}</p>
                      <p className="text-lg font-bold text-[#0F4D2E]">
                        Est. ₹{b.estimatedCost}
                      </p>
                    </div>
                  </div>

                  {/* 6-step Tracking Timeline */}
                  {b.status === "CANCELLED" ? (
                    <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 px-3 py-2 rounded-xl">
                      <XCircle className="w-4 h-4" /> Booking Cancelled
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                      {TIMELINE_STEPS.map((st, idx) => {
                        const done = idx <= stepIdx;
                        return (
                          <div
                            key={st}
                            className={`text-[10px] font-semibold px-2.5 py-2 rounded-xl border text-center ${
                              done
                                ? "bg-[#EAF5EC] border-[#4CAF50]/40 text-[#0F4D2E]"
                                : "bg-[#F8FAF8] border-[#E8EDE8] text-[#718078]"
                            }`}
                          >
                            {st.replaceAll("_", " ")}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {b.receiverName && (
                    <p className="text-xs text-[#4CAF50] font-semibold">
                      Delivered to {b.receiverName}
                      {b.deliveredAt
                        ? ` on ${formatShortDate(b.deliveredAt)}`
                        : ""}
                    </p>
                  )}

                  {b.status !== "DELIVERED" && b.status !== "CANCELLED" && (
                    <div className="flex justify-end gap-2 pt-2 border-t border-[#E8EDE8]">
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => updateStatus(b.id, "CANCELLED")}
                      >
                        Cancel
                      </Button>
                      {nextAction && (
                        <Button
                          size="sm"
                          onClick={() => updateStatus(b.id, nextAction.next)}
                        >
                          {nextAction.label}
                        </Button>
                      )}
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
