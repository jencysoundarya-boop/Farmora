"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export default function CartPage() {
  const { items, updateQty, removeItem, getSubtotal } = useCart();
  const { user } = useAuth();

  const isBusiness = user?.role === "BUSINESS_BUYER";
  const subtotal = getSubtotal(isBusiness);
  const freeThreshold = isBusiness ? 1500 : 499;
  const deliveryFee = items.length === 0 || subtotal >= freeThreshold ? 0 : 25;
  const total = subtotal + deliveryFee;

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F4D2E] mb-6">
          Your Farm Basket
        </h1>

        {items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBasket className="w-7 h-7" />}
            title="Your basket is empty"
            description="Add fresh vegetables, seasonal fruits, or heirloom grains directly from local farms."
            action={
              <Link href="/shop">
                <Button>Explore Fresh Produce</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => {
                const isBulkApplied =
                  isBusiness && item.bulkPrice && item.quantity >= item.bulkMinQty;
                const activePrice = isBulkApplied ? item.bulkPrice! : item.price;

                return (
                  <div
                    key={item.productId}
                    className="bg-white rounded-2xl border border-[#E6E1D3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-20 h-20 rounded-xl object-cover bg-[#FFF8E6] shrink-0"
                      />
                      <div>
                        <Link
                          href={`/products/${item.slug}`}
                          className="font-semibold text-[#0F4D2E] hover:underline"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-[#5C6B61]">
                          From {item.farmName} • {item.unit}
                        </p>
                        <p className="text-sm font-bold text-[#0F4D2E] mt-1">
                          ₹{activePrice}
                          {isBulkApplied && (
                            <span className="ml-2 text-[11px] font-medium text-[#4CAF50]">
                              Bulk rate applied
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="flex items-center border border-[#E6E1D3] rounded-xl p-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.productId, item.quantity - 1)
                          }
                          className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[#FFF8E6] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.productId, item.quantity + 1)
                          }
                          className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[#FFF8E6] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[70px]">
                        <p className="font-bold text-[#0F4D2E]">
                          ₹{(activePrice * item.quantity).toFixed(0)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="p-2 text-[#5C6B61] hover:text-red-600 cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary */}
            <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 h-fit space-y-4">
              <h2 className="text-lg font-bold text-[#0F4D2E]">Order Summary</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[#5C6B61]">
                  <span>Subtotal</span>
                  <span className="font-medium text-[#16241B]">
                    ₹{subtotal.toFixed(0)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5C6B61]">
                  <span>Farm Delivery</span>
                  <span className="font-medium text-[#16241B]">
                    {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                  </span>
                </div>
                {deliveryFee > 0 && (
                  <p className="text-[11px] text-[#4CAF50]">
                    Add ₹{(freeThreshold - subtotal).toFixed(0)} more for free
                    delivery!
                  </p>
                )}
                <div className="border-t border-[#E6E1D3] pt-3 flex justify-between text-base font-bold text-[#0F4D2E]">
                  <span>Total</span>
                  <span>₹{total.toFixed(0)}</span>
                </div>
              </div>

              <Link href="/checkout" className="block">
                <Button fullWidth size="lg">
                  Proceed to Checkout <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
