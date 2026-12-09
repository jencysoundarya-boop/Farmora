"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, MapPin, ShieldCheck, Truck } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";

export default function CheckoutPage() {
  const { items, getSubtotal, clearCart } = useCart();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const isBusiness = user?.role === "BUSINESS_BUYER";
  const subtotal = getSubtotal(isBusiness);
  const deliveryFee = subtotal >= (isBusiness ? 1500 : 499) ? 0 : 25;
  const total = subtotal + deliveryFee;

  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: "Home",
    fullName: "",
    phone: "",
    line1: "",
    city: "Coimbatore",
    district: "Coimbatore",
    pincode: "641001",
  });
  const [deliverySlot, setDeliverySlot] = useState("Morning (6 AM - 9 AM)");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CARD" | "COD">("UPI");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const addresses = user?.addresses || [];
  const activeAddressId =
    selectedAddressId || addresses.find((a) => a.isDefault)?.id || addresses[0]?.id || "";

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
          addressId: !useNewAddress && activeAddressId ? activeAddressId : undefined,
          newAddress: useNewAddress || !activeAddressId ? newAddress : undefined,
          deliverySlot,
          paymentMethod,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to place order");
        setSubmitting(false);
        return;
      }
      clearCart();
      router.push(`/orders/${data.order.id}`);
    } catch {
      setError("Network error while placing order");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F4D2E] mb-6">
          Secure Checkout
        </h1>

        {!authLoading && !user ? (
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-8 text-center space-y-4">
            <h2 className="text-lg font-bold text-[#0F4D2E]">
              Sign in to complete your order
            </h2>
            <p className="text-sm text-[#5C6B61]">
              Your cart items are saved. Please sign in or create an account to
              confirm delivery and payment.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/login?redirect=/checkout">
                <Button>Sign In</Button>
              </Link>
              <Link href="/register">
                <Button variant="secondary">Create Account</Button>
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handlePlaceOrder}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-2 space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}

              {/* 1. Delivery Address */}
              <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#0F4D2E] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#4CAF50]" />
                    1. Delivery Address
                  </h2>
                  {addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setUseNewAddress((v) => !v)}
                      className="text-xs font-semibold text-[#0F4D2E] underline cursor-pointer"
                    >
                      {useNewAddress ? "Choose Saved Address" : "+ Add New Address"}
                    </button>
                  )}
                </div>

                {addresses.length > 0 && !useNewAddress ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {addresses.map((addr) => {
                      const selected = activeAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => setSelectedAddressId(addr.id)}
                          className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                            selected
                              ? "border-[#0F4D2E] bg-[#E8F5E9]/60"
                              : "border-[#E6E1D3] hover:border-[#4CAF50]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#0F4D2E] uppercase">
                              {addr.label}
                            </span>
                            {selected && (
                              <CheckCircle2 className="w-4 h-4 text-[#0F4D2E]" />
                            )}
                          </div>
                          <p className="text-sm font-semibold mt-1">
                            {addr.fullName}
                          </p>
                          <p className="text-xs text-[#5C6B61]">
                            {addr.line1}, {addr.city} - {addr.pincode}
                          </p>
                          <p className="text-xs text-[#5C6B61] mt-1">
                            {addr.phone}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Full Name"
                      required
                      value={newAddress.fullName}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, fullName: e.target.value })
                      }
                      className="border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Phone Number"
                      required
                      value={newAddress.phone}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, phone: e.target.value })
                      }
                      className="border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Street / Door No."
                      required
                      value={newAddress.line1}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, line1: e.target.value })
                      }
                      className="sm:col-span-2 border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="City"
                      required
                      value={newAddress.city}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, city: e.target.value })
                      }
                      className="border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Pincode"
                      required
                      value={newAddress.pincode}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, pincode: e.target.value })
                      }
                      className="border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* 2. Delivery Slot */}
              <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-3">
                <h2 className="text-base font-bold text-[#0F4D2E] flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#4CAF50]" />
                  2. Delivery Window
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    "Morning (6 AM - 9 AM)",
                    "Midday (11 AM - 2 PM)",
                    "Evening (4 PM - 7 PM)",
                  ].map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setDeliverySlot(slot)}
                      className={`p-3 rounded-xl border text-xs font-medium cursor-pointer ${
                        deliverySlot === slot
                          ? "bg-[#E8F5E9] border-[#0F4D2E] text-[#0F4D2E]"
                          : "bg-white border-[#E6E1D3] text-[#5C6B61]"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Payment Method */}
              <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-3">
                <h2 className="text-base font-bold text-[#0F4D2E] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#4CAF50]" />
                  3. Payment Method
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: "UPI", label: "UPI (GPay / PhonePe)" },
                    { id: "CARD", label: "Card (Sandbox)" },
                    { id: "COD", label: "Cash on Delivery" },
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() =>
                        setPaymentMethod(pm.id as "UPI" | "CARD" | "COD")
                      }
                      className={`p-3 rounded-xl border text-xs font-medium cursor-pointer ${
                        paymentMethod === pm.id
                          ? "bg-[#E8F5E9] border-[#0F4D2E] text-[#0F4D2E]"
                          : "bg-white border-[#E6E1D3] text-[#5C6B61]"
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional delivery or packing instructions..."
                  rows={2}
                  className="w-full border border-[#E6E1D3] rounded-xl p-3 text-sm mt-2"
                />
              </div>
            </div>

            {/* Order Summary */}
            <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 h-fit space-y-4">
              <h2 className="text-lg font-bold text-[#0F4D2E]">
                Order Breakdown
              </h2>
              <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex justify-between text-[#5C6B61]"
                  >
                    <span className="truncate pr-2">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="font-medium text-[#16241B] shrink-0">
                      ₹{(item.price * item.quantity).toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#E6E1D3] pt-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5C6B61]">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-[#5C6B61]">
                  <span>Delivery</span>
                  <span>{deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#0F4D2E] pt-2">
                  <span>Payable Total</span>
                  <span>₹{total.toFixed(0)}</span>
                </div>
              </div>
              <Button
                type="submit"
                fullWidth
                size="lg"
                variant="accent"
                loading={submitting}
              >
                Confirm & Place Order
              </Button>
              <p className="text-[11px] text-center text-[#5C6B61] flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#4CAF50]" />
                Server-verified pricing & transaction-safe stock
              </p>
            </div>
          </form>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
