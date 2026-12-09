"use client";

import React, { useEffect, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";

interface AdminProduct {
  id: string;
  name: string;
  price: number;
  unit: string;
  stockQty: number;
  status: string;
  category: { name: string };
  farmer: { farmName: string; district: string };
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProducts = () => {
    setLoading(true);
    fetch("/api/admin/overview")
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const moderate = async (id: string, status: string) => {
    await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadProducts();
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0F4D2E]">
            Product Moderation
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6B61]">
            Review pending product listings, approve quality items, or pause
            violations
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
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Farm</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EFE4]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold text-[#0F4D2E]">
                      {p.name}
                      <span className="block text-[11px] font-normal text-[#5C6B61]">
                        {p.category.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5C6B61]">
                      {p.farmer.farmName} ({p.farmer.district})
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      ₹{p.price}/{p.unit}
                    </td>
                    <td className="px-4 py-3">{p.stockQty}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          p.status === "ACTIVE"
                            ? "success"
                            : p.status === "REJECTED"
                            ? "out_of_stock"
                            : "warning"
                        }
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {p.status !== "ACTIVE" && (
                        <button
                          type="button"
                          onClick={() => moderate(p.id, "ACTIVE")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0F4D2E] text-white text-xs font-medium cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {p.status !== "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => moderate(p.id, "REJECTED")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      )}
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
