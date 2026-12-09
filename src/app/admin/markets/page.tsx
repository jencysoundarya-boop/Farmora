"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

interface Market {
  id: string;
  name: string;
  district: string;
  dataSource: string;
  _count: { marketPrices: number };
}

export default function AdminMarketsPage() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    marketId: "",
    productName: "Farm Fresh Tomato",
    unit: "1 kg",
    minPrice: "36",
    avgPrice: "43",
    maxPrice: "50",
  });

  const loadMarkets = () => {
    setLoading(true);
    fetch("/api/admin/overview")
      .then((r) => (r.ok ? r.json() : { markets: [] }))
      .then((d) => {
        setMarkets(d.markets || []);
        if (d.markets?.[0] && !form.marketId) {
          setForm((f) => ({ ...f, marketId: d.markets[0].id }));
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMarkets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/market-intelligence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        minPrice: Number(form.minPrice),
        avgPrice: Number(form.avgPrice),
        maxPrice: Number(form.maxPrice),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg("Verified market price entry recorded.");
      loadMarkets();
    }
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0F4D2E]">
            Market Locations & Price Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6B61]">
            Manage regional agricultural mandis and publish verified price
            updates
          </p>
        </div>

        <form
          onSubmit={handleAddPrice}
          className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#0F4D2E] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#4CAF50]" />
            Publish Verified Market Price Update
          </h2>
          {msg && (
            <p className="text-xs text-[#0F4D2E] bg-[#E8F5E9] px-3 py-2 rounded-xl">
              {msg}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={form.marketId}
              onChange={(e) => setForm({ ...form, marketId: e.target.value })}
              className="border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm bg-white"
            >
              {markets.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={form.productName}
              onChange={(e) =>
                setForm({ ...form, productName: e.target.value })
              }
              placeholder="Product Name"
              className="border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              value={form.minPrice}
              onChange={(e) => setForm({ ...form, minPrice: e.target.value })}
              placeholder="Min ₹"
              className="border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              value={form.avgPrice}
              onChange={(e) => setForm({ ...form, avgPrice: e.target.value })}
              placeholder="Avg ₹"
              className="border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              value={form.maxPrice}
              onChange={(e) => setForm({ ...form, maxPrice: e.target.value })}
              placeholder="Max ₹"
              className="border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" loading={saving}>
            Record Price Update
          </Button>
        </form>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0F4D2E]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {markets.map((m) => (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-[#E6E1D3] p-5 flex items-center justify-between"
              >
                <div>
                  <h3 className="font-bold text-[#0F4D2E]">{m.name}</h3>
                  <p className="text-xs text-[#5C6B61]">
                    {m.district} • {m.dataSource}
                  </p>
                </div>
                <Badge variant="in_stock">
                  {m._count.marketPrices} records
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
