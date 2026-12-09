"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, Minus, Plus, ShoppingCart, Sprout } from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { parseImages } from "@/lib/format";
import { Badge } from "./Badge";

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  unit: string;
  price: number;
  compareAtPrice?: number | null;
  bulkPrice?: number | null;
  bulkMinQty: number;
  stockQty: number;
  imagesJson: string;
  isOrganic: boolean;
  isBestSeller?: boolean;
  farmer: {
    id: string;
    farmName: string;
    district: string;
  };
  category?: {
    name: string;
    slug: string;
  };
}

export function ProductCard({
  product,
  bulkMode = false,
}: {
  product: ProductCardData;
  bulkMode?: boolean;
}) {
  const { items, addItem, updateQty } = useCart();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [wishlisted, setWishlisted] = useState(false);

  const images = parseImages(product.imagesJson);
  const cartItem = items.find((i) => i.productId === product.id);
  const outOfStock = product.stockQty <= 0;

  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(
          ((product.compareAtPrice - product.price) / product.compareAtPrice) *
            100
        )
      : 0;

  const isBusiness = bulkMode || user?.role === "BUSINESS_BUYER";
  const displayPrice =
    isBusiness && product.bulkPrice ? product.bulkPrice : product.price;

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) return;
    setWishlisted((prev) => !prev);
    await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id }),
    });
  };

  return (
    <div className="group bg-white rounded-2xl border border-[#E6E1D3] overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] bg-[#FFF8E6] overflow-hidden">
        <img
          src={images[0]}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {product.isOrganic && <Badge variant="organic">{t("organic")}</Badge>}
          {discountPct > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FFC20E] text-[#0F4D2E]">
              -{discountPct}%
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label="Save to wishlist"
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-[#5C6B61] hover:text-red-500 shadow-xs cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${wishlisted ? "fill-red-500 text-red-500" : ""}`}
          />
        </button>
      </Link>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <Link href={`/products/${product.slug}`}>
            <h3 className="font-semibold text-[#16241B] text-sm sm:text-base line-clamp-1 group-hover:text-[#0F4D2E]">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-[#5C6B61] mt-0.5 flex items-center gap-1">
            <Sprout className="w-3.5 h-3.5 text-[#4CAF50] shrink-0" />
            <span className="truncate">
              From {product.farmer.farmName} • {product.unit}
            </span>
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-[#0F4D2E]">
                ₹{displayPrice}
              </span>
              {product.compareAtPrice && product.compareAtPrice > displayPrice && (
                <span className="text-xs text-[#5C6B61] line-through">
                  ₹{product.compareAtPrice}
                </span>
              )}
            </div>
            {outOfStock ? (
              <Badge variant="out_of_stock">{t("out_of_stock")}</Badge>
            ) : (
              <Badge variant="in_stock">{t("in_stock")}</Badge>
            )}
          </div>

          {isBusiness && product.bulkPrice && (
            <p className="text-[11px] font-medium text-[#6B4E2E] bg-[#FFF8E6] px-2.5 py-1 rounded-lg">
              Wholesale: ₹{product.bulkPrice}/{product.unit} (min {product.bulkMinQty})
            </p>
          )}

          {outOfStock ? (
            <button
              disabled
              className="w-full py-2.5 rounded-xl bg-gray-100 text-gray-400 text-xs font-medium cursor-not-allowed"
            >
              {t("out_of_stock")}
            </button>
          ) : cartItem ? (
            <div className="flex items-center justify-between bg-[#E8F5E9] border border-[#4CAF50]/30 rounded-xl px-2 py-1.5">
              <button
                type="button"
                onClick={() => updateQty(product.id, cartItem.quantity - 1)}
                className="w-7 h-7 rounded-lg bg-white text-[#0F4D2E] flex items-center justify-center hover:bg-[#0F4D2E] hover:text-white transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-semibold text-[#0F4D2E]">
                {cartItem.quantity} {t("in_cart")}
              </span>
              <button
                type="button"
                onClick={() => updateQty(product.id, cartItem.quantity + 1)}
                className="w-7 h-7 rounded-lg bg-white text-[#0F4D2E] flex items-center justify-center hover:bg-[#0F4D2E] hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() =>
                addItem(
                  {
                    productId: product.id,
                    name: product.name,
                    slug: product.slug,
                    unit: product.unit,
                    price: product.price,
                    bulkPrice: product.bulkPrice,
                    bulkMinQty: product.bulkMinQty,
                    stockQty: product.stockQty,
                    image: images[0],
                    farmName: product.farmer.farmName,
                  },
                  isBusiness ? product.bulkMinQty : 1
                )
              }
              className="w-full py-2.5 rounded-xl bg-[#0F4D2E] hover:bg-[#0A3821] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              {isBusiness
                ? `${t("add_bulk")} (${product.bulkMinQty})`
                : t("add_to_cart")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
