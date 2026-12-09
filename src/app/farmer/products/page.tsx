"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Boxes,
  CheckCircle2,
  Package,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { MetricCard } from "@/components/ui/MetricCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { parseImages } from "@/lib/format";

interface FarmerProduct {
  id: string;
  name: string;
  description: string;
  unit: string;
  price: number;
  bulkPrice?: number | null;
  stockQty: number;
  lowStockThreshold: number;
  imagesJson: string;
  status: string;
  isOrganic: boolean;
  createdAt: string;
  category: { id: string; name: string };
}

interface Category {
  id: string;
  name: string;
}

export default function FarmerProductsPage() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();

  const [products, setProducts] = useState<FarmerProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  // Modals & Forms
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [editingProduct, setEditingProduct] = useState<FarmerProduct | null>(null);
  const [stockModalProduct, setStockModalProduct] = useState<FarmerProduct | null>(null);
  const [newStockValue, setNewStockValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [form, setForm] = useState({
    name: "",
    categoryId: "",
    description: "",
    unit: "1 kg",
    price: "",
    bulkPrice: "",
    stockQty: "",
    lowStockThreshold: "10",
    imageUrl: "",
    isOrganic: true,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadData = () => {
    setLoading(true);
    Promise.all([
      fetch("/api/farmer/dashboard").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/categories").then((r) => r.json()),
    ])
      .then(([dash, cats]) => {
        setProducts(dash?.products || []);
        setCategories(cats?.categories || []);
        if (cats?.categories?.[0] && !form.categoryId) {
          setForm((f) => ({ ...f, categoryId: cats.categories[0].id }));
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authLoading && user?.role === "FARMER") {
      loadData();
    } else if (!authLoading) {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const summary = useMemo(() => {
    return {
      total: products.length,
      active: products.filter((p) => p.status === "ACTIVE").length,
      lowStock: products.filter(
        (p) => p.stockQty <= p.lowStockThreshold && p.status !== "PAUSED"
      ).length,
      paused: products.filter((p) => p.status === "PAUSED").length,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (
          search.trim() &&
          !p.name.toLowerCase().includes(search.trim().toLowerCase())
        ) {
          return false;
        }
        if (catFilter !== "all" && p.category.id !== catFilter) return false;
        if (statusFilter !== "all" && p.status !== statusFilter) return false;
        if (stockFilter === "healthy" && p.stockQty <= p.lowStockThreshold)
          return false;
        if (
          stockFilter === "low" &&
          (p.stockQty === 0 || p.stockQty > p.lowStockThreshold)
        )
          return false;
        if (stockFilter === "out" && p.stockQty > 0) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price_asc") return a.price - b.price;
        if (sortBy === "price_desc") return b.price - a.price;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [products, search, catFilter, statusFilter, stockFilter, sortBy]);

  const submitListing = async (status: "ACTIVE" | "DRAFT") => {
    setError("");
    setSaving(true);
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        categoryId: form.categoryId,
        description: form.description,
        unit: form.unit,
        price: Number(form.price),
        bulkPrice: form.bulkPrice ? Number(form.bulkPrice) : null,
        stockQty: Number(form.stockQty),
        lowStockThreshold: Number(form.lowStockThreshold || 10),
        images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
        isOrganic: form.isOrganic,
        status,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "Failed to save product");
      return;
    }
    setShowAddForm(false);
    setShowPreview(false);
    setForm({
      ...form,
      name: "",
      description: "",
      price: "",
      bulkPrice: "",
      stockQty: "",
      imageUrl: "",
    });
    showToast(
      status === "DRAFT"
        ? "Saved product as Draft."
        : "Published product to marketplace."
    );
    loadData();
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSaving(true);
    await fetch(`/api/products/${editingProduct.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingProduct.name,
        description: editingProduct.description,
        price: Number(editingProduct.price),
        stockQty: Number(editingProduct.stockQty),
        unit: editingProduct.unit,
      }),
    });
    setSaving(false);
    setEditingProduct(null);
    showToast("Product updated.");
    loadData();
  };

  const handleStockUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockModalProduct) return;
    const qty = Number(newStockValue);
    if (!Number.isFinite(qty) || qty < 0) return;
    setSaving(true);
    await fetch(`/api/products/${stockModalProduct.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stockQty: qty }),
    });
    setSaving(false);
    showToast(`Stock for ${stockModalProduct.name} updated to ${qty}.`);
    setStockModalProduct(null);
    loadData();
  };

  const handleToggleStatus = async (p: FarmerProduct) => {
    const nextStatus = p.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    if (
      nextStatus === "PAUSED" &&
      !window.confirm(`Pause "${p.name}"? Buyers will not be able to order it.`)
    ) {
      return;
    }
    await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    showToast(
      nextStatus === "PAUSED" ? `${p.name} paused.` : `${p.name} activated.`
    );
    loadData();
  };

  const handleDeleteProduct = async (p: FarmerProduct) => {
    if (
      !window.confirm(
        `Remove "${p.name}" from active marketplace listings?`
      )
    ) {
      return;
    }
    await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    showToast(`${p.name} deactivated.`);
    loadData();
  };

  return (
    <FarmerShell>
      <div className="space-y-6">
        {/* Toast Feedback */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#0F4D2E] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FFC20E]" />
            {toast}
          </div>
        )}

        {/* A. Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E8EDE8]">
          <div>
            <h1 className="text-2xl font-bold text-[#123F2B]">
              Product & Inventory Management
            </h1>
            <p className="text-xs sm:text-sm text-[#718078] mt-1">
              Manage your harvest, pricing and availability
            </p>
          </div>
          <Button onClick={() => setShowAddForm((s) => !s)}>
            <Plus className="w-4 h-4" />
            {showAddForm ? "Close Form" : `+ ${t("add_product")}`}
          </Button>
        </div>

        {/* B. Inventory Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Products"
            value={summary.total}
            icon={<Package className="w-5 h-5" />}
          />
          <MetricCard
            title="Active Products"
            value={summary.active}
            icon={<CheckCircle2 className="w-5 h-5" />}
          />
          <MetricCard
            title="Low Stock"
            value={summary.lowStock}
            icon={<Boxes className="w-5 h-5" />}
            accent="yellow"
          />
          <MetricCard
            title="Paused Products"
            value={summary.paused}
            icon={<Pause className="w-5 h-5" />}
            accent="earth"
          />
        </div>

        {/* Guided Add Product Form */}
        {showAddForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitListing("ACTIVE");
            }}
            className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-5 shadow-[0_2px_8px_rgba(15,77,46,0.05)]"
          >
            <div className="flex items-center justify-between border-b border-[#E8EDE8] pb-3">
              <h2 className="text-base font-bold text-[#123F2B]">
                Guided Add Product
              </h2>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="p-1.5 rounded-lg text-[#718078] hover:bg-[#F5F8F4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-2.5 rounded-xl">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  1. Product Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Country Brinjal"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4D2E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  2. Category *
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm({ ...form, categoryId: e.target.value })
                  }
                  className="w-full border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0F4D2E]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  3. Unit *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1 kg, 500 g bunch"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4D2E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  4. Selling Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="e.g. 42"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4D2E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  5. Bulk Pazhamudhir Price (₹ optional)
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="e.g. 34"
                  value={form.bulkPrice}
                  onChange={(e) =>
                    setForm({ ...form, bulkPrice: e.target.value })
                  }
                  className="w-full border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4D2E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  6. Available Stock Qty *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="e.g. 100"
                  value={form.stockQty}
                  onChange={(e) =>
                    setForm({ ...form, stockQty: e.target.value })
                  }
                  className="w-full border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4D2E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  7. Image URL (optional)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                  className="w-full border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4D2E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  8. Low Stock Alert Threshold
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.lowStockThreshold}
                  onChange={(e) =>
                    setForm({ ...form, lowStockThreshold: e.target.value })
                  }
                  className="w-full border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4D2E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                Description *
              </label>
              <textarea
                required
                minLength={10}
                rows={2}
                placeholder="Describe harvest freshness, variety, and farming care..."
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="w-full border border-[#E8EDE8] rounded-xl p-3 text-sm focus:outline-none focus:border-[#0F4D2E]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8EDE8]">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#123F2B]">
                <input
                  type="checkbox"
                  checked={form.isOrganic}
                  onChange={(e) =>
                    setForm({ ...form, isOrganic: e.target.checked })
                  }
                  className="accent-[#0F4D2E]"
                />
                Certified / Chemical-free Organic
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPreview((p) => !p)}
                >
                  {showPreview ? "Hide Preview" : t("preview_listing")}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  loading={saving}
                  onClick={() => submitListing("DRAFT")}
                >
                  {t("save_draft")}
                </Button>
                <Button type="submit" loading={saving}>
                  {t("publish_listing")}
                </Button>
              </div>
            </div>

            {showPreview && (
              <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-2xl p-4 flex items-center gap-4 text-xs">
                <img
                  src={
                    form.imageUrl.trim() || "/images/produce-placeholder.svg"
                  }
                  alt="Preview"
                  className="w-16 h-16 rounded-xl object-cover border border-[#E8EDE8]"
                />
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#718078]">
                    Buyer Listing Preview
                  </p>
                  <p className="text-base font-bold text-[#123F2B]">
                    {form.name || "Untitled Harvest"} ({form.unit})
                  </p>
                  <p className="text-[#718078]">{form.description}</p>
                  <p className="font-bold text-[#0F4D2E] mt-1">
                    Price: ₹{form.price || "0"} • Stock: {form.stockQty || "0"}
                  </p>
                </div>
              </div>
            )}
          </form>
        )}

        {/* Edit Product Modal */}
        {editingProduct && (
          <form
            onSubmit={handleSaveEdit}
            className="bg-[#F8FAF8] rounded-2xl border border-[#E8EDE8] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#123F2B]">
                Edit Listing — {editingProduct.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="text-xs text-[#718078] hover:underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={editingProduct.name}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, name: e.target.value })
                }
                className="bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm"
                placeholder="Product Name"
              />
              <input
                type="number"
                required
                min={1}
                value={editingProduct.price}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    price: Number(e.target.value),
                  })
                }
                className="bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm"
                placeholder="Price (₹)"
              />
              <input
                type="text"
                required
                value={editingProduct.unit}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, unit: e.target.value })
                }
                className="bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm"
                placeholder="Unit"
              />
              <Button type="submit" loading={saving}>
                Save Changes
              </Button>
            </div>
          </form>
        )}

        {/* Update Stock Modal */}
        {stockModalProduct && (
          <form
            onSubmit={handleStockUpdate}
            className="bg-[#EAF5EC]/50 rounded-2xl border border-[#4CAF50]/40 p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-bold text-[#123F2B]">
                Update Stock — {stockModalProduct.name}
              </p>
              <p className="text-xs text-[#718078]">
                Current quantity: {stockModalProduct.stockQty} (
                {stockModalProduct.unit})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                required
                value={newStockValue}
                onChange={(e) => setNewStockValue(e.target.value)}
                className="w-28 bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm"
              />
              <Button type="submit" size="sm" loading={saving}>
                Apply Stock
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setStockModalProduct(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {/* C. Search and Filtering */}
        <div className="bg-white rounded-2xl border border-[#E8EDE8] p-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl px-3 py-2 flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#718078] mr-2 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your products..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-[#718078] hover:text-[#123F2B] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs bg-white"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs bg-white"
          >
            <option value="all">All Listing Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PAUSED">Paused</option>
            <option value="DRAFT">Draft</option>
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs bg-white"
          >
            <option value="all">All Stock Levels</option>
            <option value="healthy">Healthy Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs bg-white"
          >
            <option value="newest">Recently Added</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        {/* D & E. Advanced Product Table */}
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-[#F5F8F4] rounded-xl" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            title="No products match your filters"
            description="Add a new harvest listing or clear your search/filter selections."
          />
        ) : (
          <div className="bg-white rounded-2xl border border-[#E8EDE8] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F8F4] text-[#123F2B] text-xs font-semibold uppercase tracking-wider border-b border-[#E8EDE8]">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Stock Status</th>
                  <th className="px-5 py-3.5">Listing Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EDE8]">
                {filteredProducts.map((p) => {
                  const thumb = parseImages(p.imagesJson)[0];
                  const stockHealth =
                    p.stockQty <= 0
                      ? { label: t("out_of_stock"), variant: "out_of_stock" as const }
                      : p.stockQty <= p.lowStockThreshold
                      ? { label: t("low_stock"), variant: "warning" as const }
                      : { label: t("healthy_stock"), variant: "success" as const };

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-[#F8FAF8] transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={thumb}
                            alt={p.name}
                            className="w-10 h-10 rounded-xl object-cover border border-[#E8EDE8] shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-[#123F2B]">
                              {p.name}
                            </p>
                            <p className="text-xs text-[#718078]">{p.unit}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#718078]">
                        {p.category.name}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#123F2B]">
                        ₹{p.price}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#123F2B]">
                        {p.stockQty}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={stockHealth.variant}>
                          {stockHealth.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            p.status === "ACTIVE"
                              ? "success"
                              : p.status === "PAUSED"
                              ? "neutral"
                              : "warning"
                          }
                        >
                          {p.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(p)}
                            title="Edit Product"
                            className="p-2 rounded-lg border border-[#E8EDE8] text-[#123F2B] hover:bg-[#EAF5EC] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setStockModalProduct(p);
                              setNewStockValue(String(p.stockQty));
                            }}
                            title="Update Stock"
                            className="px-2.5 py-1.5 rounded-lg border border-[#E8EDE8] text-xs font-medium text-[#123F2B] hover:bg-[#EAF5EC] cursor-pointer"
                          >
                            Stock
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(p)}
                            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-[#E8EDE8] text-[#123F2B] hover:bg-[#F5F8F4] cursor-pointer"
                          >
                            {p.status === "ACTIVE" ? (
                              <>
                                <Pause className="w-3.5 h-3.5" /> Pause
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5" /> Activate
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            title="Delete Product"
                            className="p-2 rounded-lg border border-[#E8EDE8] text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </FarmerShell>
  );
}
