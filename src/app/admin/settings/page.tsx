"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  const [retailCommission, setRetailCommission] = useState("5");
  const [bulkCommission, setBulkCommission] = useState("2.5");
  const [freeThreshold, setFreeThreshold] = useState("499");
  const [standardFee, setStandardFee] = useState("25");

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((d) => {
        for (const s of d.settings || []) {
          const val = JSON.parse(s.valueJson);
          if (s.key === "commission_rate_percent") {
            setRetailCommission(String(val.retail ?? 5));
            setBulkCommission(String(val.bulk ?? 2.5));
          }
          if (s.key === "delivery_config") {
            setFreeThreshold(String(val.freeDeliveryThreshold ?? 499));
            setStandardFee(String(val.standardFee ?? 25));
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    await Promise.all([
      fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "commission_rate_percent",
          value: {
            retail: Number(retailCommission),
            bulk: Number(bulkCommission),
          },
        }),
      }),
      fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "delivery_config",
          value: {
            freeDeliveryThreshold: Number(freeThreshold),
            standardFee: Number(standardFee),
          },
        }),
      }),
    ]);
    setSaving(false);
    setSavedMsg("Platform settings saved and audited.");
  };

  return (
    <AdminShell>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold text-[#0F4D2E]">
            Platform Settings
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6B61]">
            Configure commission rates, delivery thresholds, and service rules
          </p>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0F4D2E]" />
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-5"
          >
            {savedMsg && (
              <p className="text-xs text-[#0F4D2E] bg-[#E8F5E9] px-3.5 py-2.5 rounded-xl">
                {savedMsg}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F4D2E] mb-1">
                  Retail Commission (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={retailCommission}
                  onChange={(e) => setRetailCommission(e.target.value)}
                  className="w-full border border-[#E6E1D3] rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F4D2E] mb-1">
                  Bulk Pazhamudhir Commission (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={bulkCommission}
                  onChange={(e) => setBulkCommission(e.target.value)}
                  className="w-full border border-[#E6E1D3] rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F4D2E] mb-1">
                  Free Delivery Threshold (₹)
                </label>
                <input
                  type="number"
                  value={freeThreshold}
                  onChange={(e) => setFreeThreshold(e.target.value)}
                  className="w-full border border-[#E6E1D3] rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F4D2E] mb-1">
                  Standard Delivery Fee (₹)
                </label>
                <input
                  type="number"
                  value={standardFee}
                  onChange={(e) => setStandardFee(e.target.value)}
                  className="w-full border border-[#E6E1D3] rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <Button type="submit" loading={saving}>
              <Save className="w-4 h-4" /> Save Configuration
            </Button>
          </form>
        )}
      </div>
    </AdminShell>
  );
}
