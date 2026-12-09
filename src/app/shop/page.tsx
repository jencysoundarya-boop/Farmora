"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, Loader2, Search, SlidersHorizontal } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ProductCard, ProductCardData } from "@/components/ui/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

interface Category {
  id: string;
  name: string;
  slug: string;
  _count?: { products: number };
}

function ShopContent() {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [district, setDistrict] = useState(searchParams.get("district") || "all");
  const [organicOnly, setOrganicOnly] = useState(
    searchParams.get("organic") === "true"
  );
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== "all") params.set("category", category);
    if (search.trim()) params.set("search", search.trim());
    if (district !== "all") params.set("district", district);
    if (organicOnly) params.set("organic", "true");
    params.set("sort", sort);

    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  }, [category, search, district, organicOnly, sort]);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F4D2E]">
            Fresh Harvest Marketplace
          </h1>
          <p className="text-sm text-[#5C6B61]">
            Browse verified farm produce with transparent origin and stock
          </p>
        </div>

        {/* Search + Sort Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-white border border-[#E6E1D3] rounded-xl px-3 py-2 w-full sm:w-64">
            <Search className="w-4 h-4 text-[#5C6B61] mr-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full text-sm focus:outline-none"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="bg-white border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm text-[#16241B] focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Harvest</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#FFF8E6]/80 border border-[#E6E1D3] rounded-2xl p-4 mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4D2E] mr-1">
            <Filter className="w-3.5 h-3.5" /> Categories:
          </span>
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
              category === "all"
                ? "bg-[#0F4D2E] text-white"
                : "bg-white text-[#16241B] border border-[#E6E1D3]"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                category === cat.slug
                  ? "bg-[#0F4D2E] text-white"
                  : "bg-white text-[#16241B] border border-[#E6E1D3]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#5C6B61]" />
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="bg-white border border-[#E6E1D3] rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
            >
              <option value="all">All Districts</option>
              <option value="Coimbatore">Coimbatore</option>
              <option value="Thanjavur">Thanjavur</option>
              <option value="Nilgiris">Nilgiris</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F4D2E] bg-white border border-[#E6E1D3] px-3 py-1.5 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={organicOnly}
              onChange={(e) => setOrganicOnly(e.target.checked)}
              className="accent-[#0F4D2E]"
            />
            Organic Only
          </label>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-[#5C6B61] gap-2">
          <Loader2 className="w-7 h-7 animate-spin text-[#0F4D2E]" />
          <p className="text-sm">Loading fresh farm produce...</p>
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title="No matching produce found"
          description="Try clearing your search or switching to All Districts to view harvests from nearby farms."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setCategory("all");
                setSearch("");
                setDistrict("all");
                setOrganicOnly(false);
              }}
            >
              Reset All Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}

export default function ShopPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />
      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center py-20 text-sm text-[#5C6B61]">
            Loading catalog...
          </div>
        }
      >
        <ShopContent />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
