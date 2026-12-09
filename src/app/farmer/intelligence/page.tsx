"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Handshake,
  IndianRupee,
  Loader2,
  PieChart,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatShortDate } from "@/lib/format";

interface IntelligenceOverview {
  farmerName: string;
  farmName: string;
  district: string;
  inventoryCount: number;
  totalStockUnits: number;
  dailyActionPlan: Array<{
    id: string;
    priority: "Critical" | "High" | "Medium" | "Low";
    category: string;
    title: string;
    reason: string;
    expectedImpact: string;
    module: string;
    actionLabel: string;
    href: string;
  }>;
  sellingAdvice: {
    productName: string;
    unit: string;
    availableStock: number;
    marketDataAvailable: boolean;
    marketAverage: number | null;
    recommendedRange: string | null;
    negotiationTarget: number | null;
    recommendation: string;
    explanation: string;
    assumptions: string[];
    dataSourceLabel: string;
    lastUpdated: string | null;
    rankedOptions: Array<{
      channel: string;
      grossPricePerUnit: number;
      grossRevenue: number;
      estimatedExpenses: number;
      estimatedNetProfit: number;
      reliability: string;
      rationale: string;
    }>;
  } | null;
  buyerMatches: Array<{
    offerId: string;
    offerNumber: string;
    buyerName: string;
    productName: string;
    requestedQty: number;
    unit: string;
    offeredPrice: number;
    grossValue: number;
    estTransportCost: number;
    netEarnings: number;
    vsMarketLabel: string;
    isRepeatBuyer: boolean;
    draftCounterMessage: string;
  }>;
  profitSummary: {
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    profitMarginPct: number;
    topExpenseCategory: { category: string; amount: number } | null;
    cropProfitability: Array<{
      productName: string;
      revenue: number;
      allocatedCost: number;
      netProfit: number;
      breakEvenPerUnit: number | null;
      currentSellingPrice: number | null;
      isLossMaking: boolean;
    }>;
    costSavingTips: string[];
  };
  history: Array<{
    id: string;
    role: "user" | "ai";
    text: string;
    dataSourcesUsed?: string[];
    suggestedActions?: Array<{ label: string; href: string }>;
    createdAt: string;
  }>;
}

export default function FarmoraIntelligencePage() {
  const { language } = useLanguage();
  const [data, setData] = useState<IntelligenceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "overview" | "chat" | "selling" | "profit"
  >("overview");

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [toast, setToast] = useState("");

  const loadOverview = () => {
    setLoading(true);
    fetch("/api/farmer/ai-assistant")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const askCopilot = async (q: string) => {
    if (!q.trim() || asking) return;
    setAsking(true);
    setQuestion("");
    const res = await fetch("/api/farmer/ai-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: q, lang: language }),
    });
    const d = await res.json();
    setAsking(false);
    if (res.ok && data) {
      setData({ ...data, history: d.history || data.history });
    }
  };

  const clearHistory = async () => {
    if (!window.confirm("Clear AI conversation history?")) return;
    await fetch("/api/farmer/ai-assistant", { method: "DELETE" });
    if (data) setData({ ...data, history: [] });
  };

  const createRecommendedAlert = async () => {
    if (!data?.sellingAdvice?.negotiationTarget) return;
    const target = data.sellingAdvice.negotiationTarget;
    if (
      !window.confirm(
        `Create a price alert for ${data.sellingAdvice.productName} at ₹${target}/${data.sellingAdvice.unit}?`
      )
    ) {
      return;
    }
    const res = await fetch("/api/farmer/ai-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_PRICE_ALERT",
        productName: data.sellingAdvice.productName,
        targetPrice: target,
      }),
    });
    if (res.ok) {
      showToast(
        `Price alert created for ${data.sellingAdvice.productName} at ₹${target}.`
      );
    }
  };

  const priorityBadge = (p: string) => {
    if (p === "Critical") return "out_of_stock" as const;
    if (p === "High") return "warning" as const;
    if (p === "Medium") return "popular" as const;
    return "neutral" as const;
  };

  return (
    <FarmerShell>
      <div className="space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#104D32] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#E8B94F]" />
            {toast}
          </div>
        )}

        {/* Header */}
        <div className="bg-[#104D32] text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold text-[#E8B94F]">
              <Sparkles className="w-3.5 h-3.5" />
              FARMORA Intelligence Copilot
            </div>
            <h1 className="text-2xl font-bold">
              Your Farm. Your Data. Smarter Decisions.
            </h1>
            <p className="text-xs text-white/80">
              {data
                ? `${data.farmName} (${data.district}) • ${data.inventoryCount} products • ${data.totalStockUnits} total units`
                : "Personalized agricultural decision intelligence"}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-white/10 p-1 rounded-xl">
            {[
              { id: "overview", label: "Daily Action Plan" },
              { id: "chat", label: "AI Conversation" },
              { id: "selling", label: "Selling & Buyers" },
              { id: "profit", label: "Profit Advisor" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setActiveTab(
                    tab.id as "overview" | "chat" | "selling" | "profit"
                  )
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? "bg-[#E8B94F] text-[#104D32]"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading || !data ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-40 bg-[#F4F9F3] rounded-2xl" />
            <div className="h-56 bg-[#F4F9F3] rounded-2xl" />
          </div>
        ) : (
          <>
            {/* TAB 1: DAILY FARM ACTION PLAN */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-[#183B2B] flex items-center gap-2">
                        <ClipboardCheck className="w-5 h-5 text-[#267849]" />
                        Your Farm Action Plan – Today
                      </h2>
                      <p className="text-xs text-[#718078]">
                        Prioritized actions generated from your live orders,
                        buyer offers, harvests, and expenses
                      </p>
                    </div>
                    <Badge variant="in_stock">
                      {data.dailyActionPlan.length} Actions
                    </Badge>
                  </div>

                  {data.dailyActionPlan.length === 0 ? (
                    <p className="text-xs text-[#718078]">
                      All operations are up to date today.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {data.dailyActionPlan.map((act, idx) => (
                        <div
                          key={act.id}
                          className="bg-[#F7FAF6] border border-[#E8EDE8] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[#104D32]">
                                #{idx + 1}
                              </span>
                              <Badge variant={priorityBadge(act.priority)}>
                                {act.priority}
                              </Badge>
                              <span className="text-[11px] font-medium text-[#718078]">
                                {act.module}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-[#183B2B]">
                              {act.title}
                            </h3>
                            <p className="text-xs text-[#718078]">
                              {act.reason} •{" "}
                              <span className="text-[#267849] font-medium">
                                {act.expectedImpact}
                              </span>
                            </p>
                          </div>
                          <Link href={act.href} className="shrink-0">
                            <Button size="sm">
                              {act.actionLabel}{" "}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Button>
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Snapshot Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {data.sellingAdvice && (
                    <div className="bg-white rounded-2xl border border-[#E8EDE8] p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#183B2B] flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4 text-[#267849]" />
                          Top Selling Opportunity
                        </h3>
                        <Badge variant="popular">
                          {data.sellingAdvice.recommendation.replaceAll("_", " ")}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#718078] leading-relaxed">
                        {data.sellingAdvice.explanation}
                      </p>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setActiveTab("selling")}
                      >
                        Compare Selling Options →
                      </Button>
                    </div>
                  )}

                  <div className="bg-white rounded-2xl border border-[#E8EDE8] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#183B2B] flex items-center gap-1.5">
                        <PieChart className="w-4 h-4 text-[#267849]" />
                        Financial Health Snapshot
                      </h3>
                      <span className="text-sm font-bold text-[#104D32]">
                        ₹{data.profitSummary.netProfit.toFixed(0)} Net
                      </span>
                    </div>
                    <p className="text-xs text-[#718078]">
                      Gross sales ₹{data.profitSummary.totalRevenue.toFixed(0)}{" "}
                      minus ₹{data.profitSummary.totalExpenses.toFixed(0)}{" "}
                      recorded expenses ({data.profitSummary.profitMarginPct}%
                      margin).
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setActiveTab("profit")}
                    >
                      Open Profit Advisor →
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: AI CONVERSATION */}
            {activeTab === "chat" && (
              <div className="bg-white rounded-2xl border border-[#E8EDE8] overflow-hidden flex flex-col">
                <div className="px-5 py-4 border-b border-[#E8EDE8] flex items-center justify-between bg-[#F7FAF6]">
                  <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-[#104D32]" />
                    <div>
                      <h2 className="text-sm font-bold text-[#183B2B]">
                        Conversational Farm Intelligence (English &amp; தமிழ்)
                      </h2>
                      <p className="text-[11px] text-[#718078]">
                        Persisted conversation grounded in your Farmora records
                      </p>
                    </div>
                  </div>
                  {data.history.length > 0 && (
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear
                    </button>
                  )}
                </div>

                <div className="p-5 space-y-3 max-h-[420px] overflow-y-auto bg-[#F7FAF6]/60">
                  <div className="flex flex-wrap gap-2 pb-2">
                    {[
                      "Should I sell my tomatoes today?",
                      "Which buyer has pending offers?",
                      "Show my most profitable crop.",
                      "How much stock do I have?",
                      "என் லாபம் எவ்வளவு?",
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => askCopilot(prompt)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-[#E8EDE8] text-xs font-medium text-[#104D32] hover:bg-[#EAF5EC] cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  {data.history.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-2xl text-xs space-y-2 ${
                        m.role === "user"
                          ? "bg-[#104D32] text-white ml-10"
                          : "bg-white border border-[#E8EDE8] text-[#183B2B] mr-10"
                      }`}
                    >
                      <p className="leading-relaxed">{m.text}</p>
                      {m.dataSourcesUsed && (
                        <p className="text-[10px] text-[#718078]">
                          Sources: {m.dataSourcesUsed.join(" • ")}
                        </p>
                      )}
                      {m.suggestedActions && (
                        <div className="flex flex-wrap gap-2">
                          {m.suggestedActions.map((act) => (
                            <Link
                              key={act.href}
                              href={act.href}
                              className="text-[11px] font-semibold text-[#104D32] bg-[#EAF5EC] px-2.5 py-1 rounded-lg hover:underline"
                            >
                              {act.label} →
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}

                  {asking && (
                    <div className="flex items-center gap-2 text-xs text-[#718078]">
                      <Loader2 className="w-4 h-4 animate-spin text-[#104D32]" />
                      Analyzing your farm records...
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    askCopilot(question);
                  }}
                  className="p-4 border-t border-[#E8EDE8] bg-white flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask in English or தமிழ் (e.g. Should I sell today?)..."
                    className="flex-1 border border-[#E8EDE8] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#104D32]"
                  />
                  <Button type="submit" loading={asking}>
                    <Send className="w-4 h-4" /> Ask AI
                  </Button>
                </form>
              </div>
            )}

            {/* TAB 3: SMART SELLING ADVISOR & BUYER MATCHING */}
            {activeTab === "selling" && (
              <div className="space-y-6">
                {data.sellingAdvice && (
                  <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold text-[#183B2B]">
                          Smart Selling Advisor — {data.sellingAdvice.productName}
                        </h2>
                        <p className="text-xs text-[#718078]">
                          Source: {data.sellingAdvice.dataSourceLabel}
                          {data.sellingAdvice.lastUpdated
                            ? ` • Updated ${formatShortDate(
                                data.sellingAdvice.lastUpdated
                              )}`
                            : ""}
                        </p>
                      </div>
                      {data.sellingAdvice.negotiationTarget && (
                        <Button
                          size="sm"
                          variant="accent"
                          onClick={createRecommendedAlert}
                        >
                          <Bell className="w-3.5 h-3.5" /> Set Target Alert (₹
                          {data.sellingAdvice.negotiationTarget})
                        </Button>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-[#183B2B] bg-[#EAF5EC]/70 border border-[#4CAF50]/30 rounded-xl p-4">
                      {data.sellingAdvice.explanation}
                    </p>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-[#F5F8F4] text-[#183B2B] text-xs uppercase border-b border-[#E8EDE8]">
                          <tr>
                            <th className="px-4 py-3">Selling Channel</th>
                            <th className="px-4 py-3">Gross Rate</th>
                            <th className="px-4 py-3">Gross Revenue</th>
                            <th className="px-4 py-3">Est. Expenses</th>
                            <th className="px-4 py-3">Est. Net Profit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8EDE8]">
                          {data.sellingAdvice.rankedOptions.map((opt) => (
                            <tr key={opt.channel} className="hover:bg-[#F7FAF6]">
                              <td className="px-4 py-3 font-semibold text-[#183B2B]">
                                {opt.channel}
                                <span className="block text-[11px] font-normal text-[#718078]">
                                  {opt.rationale}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                ₹{opt.grossPricePerUnit}
                              </td>
                              <td className="px-4 py-3">
                                ₹{opt.grossRevenue.toLocaleString("en-IN")}
                              </td>
                              <td className="px-4 py-3 text-red-700">
                                -₹{opt.estimatedExpenses}
                              </td>
                              <td className="px-4 py-3 font-bold text-[#104D32]">
                                ₹{opt.estimatedNetProfit.toLocaleString("en-IN")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="text-[11px] text-[#718078] space-y-0.5">
                      {data.sellingAdvice.assumptions.map((a, i) => (
                        <p key={i}>• {a}</p>
                      ))}
                    </div>
                  </div>
                )}

                {/* Buyer Matching & Negotiation Drafts */}
                <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#183B2B] flex items-center gap-2">
                    <Handshake className="w-4 h-4 text-[#267849]" />
                    AI Buyer Matching &amp; Negotiation Drafts
                  </h2>
                  {data.buyerMatches.length === 0 ? (
                    <p className="text-xs text-[#718078]">
                      No pending B2B offers to analyze right now.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {data.buyerMatches.map((bm) => (
                        <div
                          key={bm.offerId}
                          className="bg-[#F7FAF6] border border-[#E8EDE8] rounded-xl p-4 space-y-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-[#183B2B]">
                                {bm.buyerName} ({bm.offerNumber})
                              </span>
                              {bm.isRepeatBuyer && (
                                <Badge variant="success" className="ml-2">
                                  Repeat Buyer
                                </Badge>
                              )}
                            </div>
                            <span className="font-bold text-[#104D32]">
                              Est. Net: ₹{bm.netEarnings.toLocaleString("en-IN")}
                            </span>
                          </div>
                          <p className="text-[#718078]">
                            {bm.productName} • {bm.requestedQty} {bm.unit} @ ₹
                            {bm.offeredPrice}/{bm.unit} ({bm.vsMarketLabel})
                          </p>
                          <div className="bg-white border border-[#E8EDE8] rounded-lg p-3 flex items-center justify-between gap-3">
                            <p className="text-[#183B2B] italic">
                              &quot;{bm.draftCounterMessage}&quot;
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(
                                  bm.draftCounterMessage
                                );
                                showToast("Negotiation message copied!");
                              }}
                              className="p-1.5 rounded-lg border border-[#E8EDE8] hover:bg-[#EAF5EC] shrink-0 cursor-pointer"
                              title="Copy draft"
                            >
                              <Copy className="w-3.5 h-3.5 text-[#104D32]" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: AI PROFIT & BREAK-EVEN ADVISOR */}
            {activeTab === "profit" && (
              <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#183B2B] flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-[#267849]" />
                    AI Farm Profit &amp; Break-Even Advisor
                  </h2>
                  <Link
                    href="/farmer/profit"
                    className="text-xs font-semibold text-[#104D32] hover:underline"
                  >
                    Open Full Profit Ledger →
                  </Link>
                </div>

                <div className="space-y-2">
                  {data.profitSummary.costSavingTips.map((tip, i) => (
                    <div
                      key={i}
                      className="bg-[#FFF8E6]/80 border border-[#E8B94F]/50 rounded-xl px-4 py-2.5 text-xs text-[#183B2B]"
                    >
                      • {tip}
                    </div>
                  ))}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#F5F8F4] text-[#183B2B] text-xs uppercase border-b border-[#E8EDE8]">
                      <tr>
                        <th className="px-4 py-3">Crop</th>
                        <th className="px-4 py-3">Revenue</th>
                        <th className="px-4 py-3">Allocated Cost</th>
                        <th className="px-4 py-3">Break-Even / Unit</th>
                        <th className="px-4 py-3">Current Price</th>
                        <th className="px-4 py-3">Net Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EDE8]">
                      {data.profitSummary.cropProfitability.map((c) => (
                        <tr key={c.productName}>
                          <td className="px-4 py-3 font-semibold text-[#183B2B]">
                            {c.productName}
                          </td>
                          <td className="px-4 py-3">₹{c.revenue}</td>
                          <td className="px-4 py-3 text-[#718078]">
                            ₹{c.allocatedCost}
                          </td>
                          <td className="px-4 py-3">
                            {c.breakEvenPerUnit !== null
                              ? `₹${c.breakEvenPerUnit}`
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            {c.currentSellingPrice !== null
                              ? `₹${c.currentSellingPrice}`
                              : "—"}
                          </td>
                          <td
                            className={`px-4 py-3 font-bold ${
                              c.isLossMaking
                                ? "text-red-600"
                                : "text-[#104D32]"
                            }`}
                          >
                            ₹{c.netProfit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </FarmerShell>
  );
}
