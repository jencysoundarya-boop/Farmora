"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Sprout,
  Star,
  TrendingUp,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { formatShortDate, parseImages } from "@/lib/format";

interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  unit: string;
  price: number;
  compareAtPrice?: number | null;
  bulkPrice?: number | null;
  bulkMinQty: number;
  stockQty: number;
  imagesJson: string;
  isOrganic: boolean;
  originLocation?: string;
  harvestDate?: string;
  category: { name: string; slug: string };
  farmer: {
    id: string;
    farmName: string;
    district: string;
    location: string;
    farmingMethod: string;
    rating: number;
    description?: string;
  };
  reviews: Array<{
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
    user: { id: string; name: string };
  }>;
}

interface MarketRef {
  id: string;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  sourceLabel: string;
  isVerifiedSource: boolean;
  market: { name: string; district: string };
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { addItem } = useCart();
  const { user } = useAuth();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [marketPrices, setMarketPrices] = useState<MarketRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = () => {
    fetch(`/api/products/${id}`)
      .then((r) => r.json())
      .then((d) => {
        setProduct(d.product || null);
        setMarketPrices(d.marketPrices || []);
        if (d.product && user?.role === "BUSINESS_BUYER") {
          setQty(d.product.bulkMinQty || 10);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !comment.trim()) return;
    setSubmittingReview(true);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id, rating, comment }),
    });
    setSubmittingReview(false);
    if (res.ok) {
      setComment("");
      loadProduct();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F4D2E] hover:underline mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </Link>

        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#0F4D2E]" />
          </div>
        ) : !product ? (
          <div className="py-20 text-center text-[#5C6B61]">
            Product not found.
          </div>
        ) : (
          <div className="space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Image */}
              <div className="bg-[#FFF8E6] rounded-3xl border border-[#E6E1D3] overflow-hidden aspect-[4/3]">
                <img
                  src={parseImages(product.imagesJson)[0]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Info */}
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">{product.category.name}</Badge>
                  {product.isOrganic && <Badge variant="organic">Organic</Badge>}
                  {product.stockQty > 0 ? (
                    <Badge variant="in_stock">
                      In Stock ({product.stockQty} available)
                    </Badge>
                  ) : (
                    <Badge variant="out_of_stock">Out of Stock</Badge>
                  )}
                </div>

                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#0F4D2E]">
                    {product.name}
                  </h1>
                  <p className="text-sm text-[#5C6B61] mt-2 leading-relaxed">
                    {product.description}
                  </p>
                </div>

                {/* Pricing */}
                <div className="bg-[#FFF8E6]/80 border border-[#E6E1D3] rounded-2xl p-5 space-y-2">
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-bold text-[#0F4D2E]">
                      ₹{product.price}
                    </span>
                    <span className="text-sm text-[#5C6B61]">
                      per {product.unit}
                    </span>
                    {product.compareAtPrice &&
                      product.compareAtPrice > product.price && (
                        <span className="text-sm text-[#5C6B61] line-through">
                          ₹{product.compareAtPrice}
                        </span>
                      )}
                  </div>
                  {product.bulkPrice && (
                    <p className="text-xs font-medium text-[#6B4E2E]">
                      Pazhamudhir / Bulk Rate: ₹{product.bulkPrice} per{" "}
                      {product.unit} (orders ≥ {product.bulkMinQty} units)
                    </p>
                  )}
                </div>

                {/* Quantity & Add to Cart */}
                {product.stockQty > 0 && (
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center border border-[#E6E1D3] bg-white rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#FFF8E6] cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-12 text-center font-semibold text-[#0F4D2E]">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQty((q) => Math.min(product.stockQty, q + 1))
                        }
                        className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#FFF8E6] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <Button
                      size="lg"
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
                            image: parseImages(product.imagesJson)[0],
                            farmName: product.farmer.farmName,
                          },
                          qty
                        )
                      }
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Add to Cart — ₹
                      {(
                        (user?.role === "BUSINESS_BUYER" &&
                        product.bulkPrice &&
                        qty >= product.bulkMinQty
                          ? product.bulkPrice
                          : product.price) * qty
                      ).toFixed(0)}
                    </Button>
                  </div>
                )}

                {/* Freshness & Farm Card */}
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sprout className="w-5 h-5 text-[#4CAF50]" />
                      <h3 className="font-semibold text-[#0F4D2E]">
                        {product.farmer.farmName}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B4E2E]">
                      <Star className="w-3.5 h-3.5 fill-[#FFC20E] text-[#FFC20E]" />
                      {product.farmer.rating.toFixed(1)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#5C6B61]">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#4CAF50]" />
                      Origin: {product.originLocation || product.farmer.district}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4CAF50]" />
                      {product.harvestDate || "Fresh Harvest"}
                    </p>
                  </div>
                  <p className="text-xs text-[#5C6B61]">
                    Method: {product.farmer.farmingMethod}
                  </p>
                </div>
              </div>
            </div>

            {/* Market Price Reference (if available) */}
            {marketPrices.length > 0 && (
              <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-[#0F4D2E]" />
                    <h2 className="text-lg font-bold text-[#0F4D2E]">
                      Local Market Price Reference
                    </h2>
                  </div>
                  <Badge variant="warning">
                    {marketPrices[0].isVerifiedSource
                      ? "Verified Mandi Feed"
                      : "Dev Reference Sample (Not Live)"}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {marketPrices.slice(0, 3).map((m) => (
                    <div
                      key={m.id}
                      className="bg-[#FFF8E6]/60 border border-[#E6E1D3] rounded-xl p-4"
                    >
                      <p className="text-xs font-semibold text-[#0F4D2E]">
                        {m.market.name}
                      </p>
                      <p className="text-xl font-bold text-[#0F4D2E] mt-1">
                        ₹{m.avgPrice}{" "}
                        <span className="text-xs font-normal text-[#5C6B61]">
                          avg
                        </span>
                      </p>
                      <p className="text-[11px] text-[#5C6B61] mt-1">
                        Range: ₹{m.minPrice} – ₹{m.maxPrice}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-5">
              <h2 className="text-lg font-bold text-[#0F4D2E]">
                Customer Reviews ({product.reviews.length})
              </h2>

              {user && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="bg-[#FFF8E6]/60 border border-[#E6E1D3] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-semibold text-[#0F4D2E]">
                      Rating:
                    </label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="bg-white border border-[#E6E1D3] rounded-lg px-2.5 py-1 text-xs"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r} Stars
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share freshness & quality feedback..."
                    rows={2}
                    className="w-full bg-white border border-[#E6E1D3] rounded-xl p-3 text-sm focus:outline-none"
                    required
                  />
                  <Button type="submit" size="sm" loading={submittingReview}>
                    Post Review
                  </Button>
                </form>
              )}

              <div className="space-y-3">
                {product.reviews.length === 0 ? (
                  <p className="text-sm text-[#5C6B61]">
                    No reviews yet. Be the first to review this harvest!
                  </p>
                ) : (
                  product.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="border-b border-[#F2EFE4] pb-3 last:border-b-0"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#0F4D2E]">
                          {rev.user.name}
                        </span>
                        <span className="text-[#5C6B61]">
                          {formatShortDate(rev.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 my-1">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="w-3.5 h-3.5 fill-[#FFC20E] text-[#FFC20E]"
                          />
                        ))}
                      </div>
                      <p className="text-sm text-[#16241B]">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
