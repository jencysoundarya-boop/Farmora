"use client";

import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CheckCircle2,
  Download,
  IndianRupee,
  Percent,
  PieChart,
  Plus,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Button } from "@/components/ui/Button";
import { MetricCard } from "@/components/ui/MetricCard";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatShortDate } from "@/lib/format";

const EXPENSE_CATEGORIES = [
  "SEEDS",
  "FERTILIZERS",
  "PESTICIDES",
  "LABOUR",
  "IRRIGATION",
  "ELECTRICITY",
  "EQUIPMENT",
  "PACKAGING",
  "TRANSPORTATION",
  "STORAGE",
  "OTHER",
];

interface ProfitResponse {
  summary: {
    totalSales: number;
    totalExpenses: number;
    grossProfit: number;
    netProfit: number;
    profitMargin: number;
    receivedPayments: number;
    pendingPayments: number;
    hasRecordedCosts: boolean;
  };
  expenseByCategory: Array<{ category: string; amount: number }>;
  productProfitability: Array<{
    productId: string;
    name: string;
    revenue: number;
    directCost: number;
    allocatedShared: number;
    totalAllocatedCost: number;
    netProfit: number;
    margin: number;
  }>;
  orderProfitability: Array<{
    orderNumber: string;
    date: string;
    revenue: number;
    allocatedCost: number;
    netEarnings: number;
    paymentStatus: string;
  }>;
  expenses: Array<{
    id: string;
    category: string;
    amount: number;
    expenseDate: string;
    notes?: string | null;
    product?: { name: string } | null;
  }>;
  products: Array<{ id: string; name: string }>;
}

export default function RealProfitPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<ProfitResponse | null>(null);
  const [days, setDays] = useState(365);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const [form, setForm] = useState({
    category: "SEEDS",
    amount: "",
    productId: "",
    expenseDate: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const loadData = () => {
    setLoading(true);
    fetch(`/api/farmer/profit?days=${days}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/farmer/profit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        amount: Number(form.amount),
        productId: form.productId || null,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setShowForm(false);
      setForm({ ...form, amount: "", notes: "" });
      showToast("Expense recorded and profit recalculated.");
      loadData();
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!window.confirm("Delete this expense record?")) return;
    await fetch(`/api/farmer/profit?id=${id}`, { method: "DELETE" });
    showToast("Expense deleted.");
    loadData();
  };

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ["Product", "Revenue", "DirectCost", "SharedAllocated", "NetProfit", "Margin%"],
      ...data.productProfitability.map((p) => [
        p.name,
        String(p.revenue),
        String(p.directCost),
        String(p.allocatedShared),
        String(p.netProfit),
        String(p.margin),
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "farmora-profitability-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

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
              Real Profit Calculator & {t("profit_analytics")}
            </h1>
            <p className="text-xs sm:text-sm text-[#718078] mt-1">
              Track actual farm expenses, separate cash received from pending
              payouts, and measure true net margin
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs bg-white font-medium"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Quarterly (90D)</option>
              <option value={365}>Yearly (365D)</option>
            </select>
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              <Download className="w-4 h-4" /> Export CSV
            </Button>
            <Button size="sm" onClick={() => setShowForm((s) => !s)}>
              <Plus className="w-4 h-4" /> Record Expense
            </Button>
          </div>
        </div>

        {/* Add Expense Form */}
        {showForm && (
          <form
            onSubmit={handleAddExpense}
            className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E8EDE8] pb-3">
              <h2 className="text-base font-bold text-[#123F2B]">
                Record Farm Expense
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-[#718078] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm bg-white"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Amount (₹)"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
              <select
                value={form.productId}
                onChange={(e) =>
                  setForm({ ...form, productId: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm bg-white"
              >
                <option value="">Shared Farm Expense (Proportional)</option>
                {(data?.products || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    Direct to: {p.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={form.expenseDate}
                onChange={(e) =>
                  setForm({ ...form, expenseDate: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                placeholder="Expense notes (e.g. Vermicompost, crate labour)"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="flex-1 min-w-[220px] border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-sm"
              />
              <Button type="submit" loading={saving}>
                Save Expense
              </Button>
            </div>
          </form>
        )}

        {loading || !data ? (
          <div className="space-y-4 animate-pulse">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 bg-[#F5F8F4] rounded-2xl" />
              ))}
            </div>
            <div className="h-64 bg-[#F5F8F4] rounded-2xl" />
          </div>
        ) : (
          <>
            {/* Financial Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                title="Total Sales (Revenue)"
                value={`₹${data.summary.totalSales.toFixed(0)}`}
                subtitle={`Cash Received: ₹${data.summary.receivedPayments.toFixed(0)}`}
                icon={<IndianRupee className="w-5 h-5" />}
              />
              <MetricCard
                title="Total Expenses"
                value={`₹${data.summary.totalExpenses.toFixed(0)}`}
                subtitle={`${data.expenses.length} recorded entries`}
                icon={<PieChart className="w-5 h-5" />}
                accent="earth"
              />
              <MetricCard
                title="Net Profit"
                value={`₹${data.summary.netProfit.toFixed(0)}`}
                subtitle={
                  data.summary.hasRecordedCosts
                    ? "Revenue minus recorded costs"
                    : "No expenses entered yet"
                }
                icon={<TrendingUp className="w-5 h-5" />}
                accent="yellow"
              />
              <MetricCard
                title="Profit Margin"
                value={`${data.summary.profitMargin}%`}
                subtitle={`Pending Settlement: ₹${data.summary.pendingPayments.toFixed(0)}`}
                icon={<Percent className="w-5 h-5" />}
              />
            </div>

            {/* Expense Breakdown Chart + Recent Expenses */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                <h2 className="text-base font-bold text-[#123F2B]">
                  Expense Category Breakdown
                </h2>
                {data.expenseByCategory.length === 0 ? (
                  <p className="text-xs text-[#718078]">
                    Record farm expenses to visualize your cost structure.
                  </p>
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.expenseByCategory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE8" />
                        <XAxis
                          dataKey="category"
                          tick={{ fontSize: 10, fill: "#718078" }}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: "#718078" }}
                          unit="₹"
                        />
                        <Tooltip />
                        <Bar
                          dataKey="amount"
                          name="Expense (₹)"
                          fill="#0F4D2E"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                <h2 className="text-base font-bold text-[#123F2B] flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-[#4CAF50]" />
                  Recorded Expense Ledger
                </h2>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {data.expenses.length === 0 ? (
                    <p className="text-xs text-[#718078]">
                      No expenses recorded in this period.
                    </p>
                  ) : (
                    data.expenses.map((exp) => (
                      <div
                        key={exp.id}
                        className="flex items-center justify-between gap-3 bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#123F2B]">
                            {exp.category}{" "}
                            {exp.product ? `• ${exp.product.name}` : "• Shared"}
                          </p>
                          <p className="text-[11px] text-[#718078]">
                            {formatShortDate(exp.expenseDate)}
                            {exp.notes ? ` — ${exp.notes}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#123F2B]">
                            ₹{exp.amount}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                            aria-label="Delete expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Product-wise Profitability Table */}
            <div className="bg-white rounded-2xl border border-[#E8EDE8] overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E8EDE8]">
                <h2 className="text-base font-bold text-[#123F2B]">
                  Product-wise Profitability (Direct + Proportional Shared Costs)
                </h2>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F8F4] text-[#123F2B] text-xs font-semibold uppercase border-b border-[#E8EDE8]">
                  <tr>
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-5 py-3.5">Revenue</th>
                    <th className="px-5 py-3.5">Direct Costs</th>
                    <th className="px-5 py-3.5">Shared Allocated</th>
                    <th className="px-5 py-3.5">Net Profit</th>
                    <th className="px-5 py-3.5">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EDE8]">
                  {data.productProfitability.map((p) => (
                    <tr key={p.productId} className="hover:bg-[#F8FAF8]">
                      <td className="px-5 py-3.5 font-semibold text-[#123F2B]">
                        {p.name}
                      </td>
                      <td className="px-5 py-3.5">₹{p.revenue}</td>
                      <td className="px-5 py-3.5 text-[#718078]">
                        ₹{p.directCost}
                      </td>
                      <td className="px-5 py-3.5 text-[#718078]">
                        ₹{p.allocatedShared}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-[#0F4D2E]">
                        ₹{p.netProfit}
                      </td>
                      <td className="px-5 py-3.5 font-semibold">{p.margin}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </FarmerShell>
  );
}
