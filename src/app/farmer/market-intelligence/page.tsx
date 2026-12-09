"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Calculator,
  CalendarClock,
  Eye,
  Handshake,
  HelpCircle,
  Info,
  LineChart as LineChartIcon,
  MapPin,
  Pencil,
  PieChart,
  Search,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  X,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MarketMap } from "@/components/ui/MarketMap";
import { formatShortDate } from "@/lib/format";

interface MandiRow {
  id: string;
  marketId: string;
  minPrice: number;
  modalPrice: number;
  avgPrice: number;
  maxPrice: number;
  unit: string;
  recordedAt: string;
  sourceLabel: string;
  isVerifiedSource: boolean;
  movementPct: number;
  distanceKm: number;
  estTransportCost: number;
  netExpectedValue: number;
  market: {
    id: string;
    name: string;
    district: string;
    latitude: number;
    longitude: number;
  };
}

interface MarketIntelResponse {
  trackedProducts: Array<{ productName: string; unit: string }>;
  selectedProduct: string;
  marketComparison: MandiRow[];
  trendSeries: Array<{
    date: string;
    minPrice: number;
    modalPrice: number;
    avgPrice: number;
    maxPrice: number;
  }>;
  predictionSeries: Array<{
    date: string;
    historical: number | null;
    predicted: number | null;
  }>;
  prediction: {
    expected7dPrice: number;
    expected15dPrice: number;
    expected30dPrice: number;
    forecastConfidence: string;
    marketTrend: string;
  };
  advisory: {
    available: boolean;
    currentFarmerPrice: number;
    marketAverage: number | null;
    marketMin: number | null;
    marketMax: number | null;
    trendPercent: number;
    trendDirection: "UP" | "DOWN" | "STABLE";
    suggestedMin: number | null;
    suggestedMax: number | null;
    suggestedNegotiationPrice: number | null;
    bestMandi: MandiRow | null;
    minMandiName: string;
    maxMandiName: string;
    potentialExtraEarnings: number;
    actionSignal: string;
    positioning: string;
    explanation: string;
  };
  priceAlerts: Array<{
    id: string;
    productName: string;
    targetPrice: number;
    enabled?: boolean;
    createdAt: string;
  }>;
  metadata: {
    lastUpdated: string | null;
    isVerifiedSource: boolean;
    sourceLabel: string;
  };
}

export default function MarketIntelligencePage() {
  const [data, setData] = useState<MarketIntelResponse | null>(null);
  const [selectedProduct, setSelectedProduct] = useState("Farm Fresh Tomato");
  const [district, setDistrict] = useState("all");
  const [grade, setGrade] = useState("Grade A");
  const [quantity, setQuantity] = useState("500");
  const [unit, setUnit] = useState("kg");
  const [farmerPrice, setFarmerPrice] = useState("42");
  const [forecastHorizon, setForecastHorizon] = useState<7 | 15 | 30>(15);
  const [histRange, setHistRange] = useState<"7d" | "15d" | "30d" | "90d">("7d");
  const [loading, setLoading] = useState(true);

  const alertsSectionRef = useRef<HTMLDivElement>(null);
  const mandisSectionRef = useRef<HTMLDivElement>(null);
  const predictionSectionRef = useRef<HTMLDivElement>(null);

  // Table search, sort, pagination & detail modal
  const [tableSearch, setTableSearch] = useState("");
  const [tableSort, setTableSort] = useState<"avg_desc" | "net_desc" | "dist_asc">("net_desc");
  const [page, setPage] = useState(1);
  const [detailMandi, setDetailMandi] = useState<MandiRow | null>(null);

  // Interactive Profit Calculator state
  const [calcQty, setCalcQty] = useState("500");
  const [calcPrice, setCalcPrice] = useState("42");
  const [calcTransport, setCalcTransport] = useState("450");
  const [calcPackaging, setCalcPackaging] = useState("250");
  const [calcCommissionPct, setCalcCommissionPct] = useState("0");
  const [calcOther, setCalcOther] = useState("100");

  // Smart Price Alerts state
  const [alertTargetPrice, setAlertTargetPrice] = useState("50");
  const [savingAlert, setSavingAlert] = useState(false);

  const fetchIntel = () => {
    setLoading(true);
    const params = new URLSearchParams({
      product: selectedProduct,
      district,
      farmerPrice: farmerPrice || "42",
      grade,
      quantity: quantity || "500",
      unit,
    });
    fetch(`/api/market-intelligence?${params.toString()}`)
      .then((r) => r.json())
      .then((d: MarketIntelResponse) => {
        setData(d);
        setCalcQty(quantity || "500");
        setCalcPrice(farmerPrice || "42");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchIntel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProduct, district, grade, unit]);

  // Profit Calculator math
  const profitCalc = useMemo(() => {
    const q = Math.max(0, Number(calcQty) || 0);
    const p = Math.max(0, Number(calcPrice) || 0);
    const gross = q * p;
    const comm = (gross * (Number(calcCommissionPct) || 0)) / 100;
    const totalExpenses =
      (Number(calcTransport) || 0) +
      (Number(calcPackaging) || 0) +
      comm +
      (Number(calcOther) || 0);
    const net = gross - totalExpenses;
    const perKg = q > 0 ? Number((net / q).toFixed(2)) : 0;
    const marginPct = gross > 0 ? Number(((net / gross) * 100).toFixed(1)) : 0;
    return { gross, totalExpenses, net, perKg, marginPct };
  }, [calcQty, calcPrice, calcTransport, calcPackaging, calcCommissionPct, calcOther]);

  const filteredTableRows = useMemo(() => {
    const rows = (data?.marketComparison || []).filter(
      (r) =>
        !tableSearch.trim() ||
        r.market.name.toLowerCase().includes(tableSearch.trim().toLowerCase()) ||
        r.market.district.toLowerCase().includes(tableSearch.trim().toLowerCase())
    );
    return rows.sort((a, b) => {
      if (tableSort === "avg_desc") return b.avgPrice - a.avgPrice;
      if (tableSort === "dist_asc") return a.distanceKm - b.distanceKm;
      return b.netExpectedValue - a.netExpectedValue;
    });
  }, [data, tableSearch, tableSort]);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredTableRows.length / pageSize));
  const pagedRows = filteredTableRows.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const visiblePredictionSeries = useMemo(() => {
    if (!data?.predictionSeries) return [];
    if (forecastHorizon === 7) {
      return data.predictionSeries.filter(
        (p) => p.date !== "+15D Est." && p.date !== "+30D Est."
      );
    }
    if (forecastHorizon === 15) {
      return data.predictionSeries.filter((p) => p.date !== "+30D Est.");
    }
    return data.predictionSeries;
  }, [data, forecastHorizon]);

  const handleAlertAction = async (payload: Record<string, unknown>) => {
    setSavingAlert(true);
    const res = await fetch("/api/market-intelligence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSavingAlert(false);
    if (res.ok) fetchIntel();
  };

  const priceDiff =
    data?.advisory.marketAverage != null
      ? data.advisory.currentFarmerPrice - data.advisory.marketAverage
      : 0;

  return (
    <FarmerShell>
      <div className="space-y-6">
        {/* 3. Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E8EDE8]">
          <div>
            <h1 className="text-2xl font-bold text-[#123F2B]">
              Market Intelligence & AI Price Assistant
            </h1>
            <p className="text-xs sm:text-sm text-[#718078] mt-1">
              Get real-time mandi prices, AI price predictions, and profit
              insights to sell smarter.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#EAF5EC] text-[#105638] border border-[#4CAF50]/30">
              <Sparkles className="w-3 h-3 text-[#4CAF50]" />
              AI Powered
            </span>
            {data?.metadata && (
              <Badge
                variant={data.metadata.isVerifiedSource ? "success" : "warning"}
              >
                {data.metadata.isVerifiedSource ? "LIVE DATA" : "SAMPLE DATA"}
              </Badge>
            )}
            <select
              aria-label="Forecast period"
              value={forecastHorizon}
              onChange={(e) =>
                setForecastHorizon(Number(e.target.value) as 7 | 15 | 30)
              }
              className="border border-[#E8EDE8] rounded-xl px-3 py-1.5 text-xs font-semibold bg-white text-[#123F2B]"
            >
              <option value={7}>7 Days Forecast</option>
              <option value={15}>15 Days Forecast</option>
              <option value={30}>30 Days Forecast</option>
            </select>
            {data?.metadata.lastUpdated && (
              <span className="text-[11px] text-[#718078]">
                Updated {formatShortDate(data.metadata.lastUpdated)}
              </span>
            )}
          </div>
        </div>

        {/* 4. Price Evaluation Form */}
        <div className="bg-white rounded-2xl border border-[#E8EDE8] p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                Product
              </label>
              <select
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
                className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm bg-white"
              >
                {(
                  data?.trackedProducts || [
                    { productName: "Farm Fresh Tomato", unit: "1 kg" },
                  ]
                ).map((tp) => (
                  <option key={tp.productName} value={tp.productName}>
                    {tp.productName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                Market / District
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm bg-white"
              >
                <option value="all">All Nearby Mandis</option>
                <option value="Coimbatore">Coimbatore</option>
                <option value="Dindigul">Dindigul</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                Quality / Grade
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm bg-white"
              >
                <option value="Grade A">A Grade</option>
                <option value="Organic">Organic</option>
                <option value="Grade B">B Grade</option>
              </select>
            </div>

            <div className="flex gap-1.5">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  Qty
                </label>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full border border-[#E8EDE8] rounded-xl px-2.5 py-2 text-sm"
                />
              </div>
              <div className="w-20">
                <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                  Unit
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full border border-[#E8EDE8] rounded-xl px-2 py-2 text-sm bg-white"
                >
                  <option value="kg">kg</option>
                  <option value="quintal">qtl</option>
                  <option value="tonne">ton</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123F2B] mb-1">
                Selling Price (₹/kg)
              </label>
              <input
                type="number"
                min={1}
                value={farmerPrice}
                onChange={(e) => setFarmerPrice(e.target.value)}
                className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <Button fullWidth onClick={fetchIntel}>
              Evaluate Price
            </Button>
          </div>
        </div>

        {loading || !data ? (
          <div className="space-y-4 animate-pulse">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 bg-[#F4F9F3] rounded-2xl" />
              ))}
            </div>
            <div className="h-64 bg-[#F4F9F3] rounded-2xl" />
          </div>
        ) : (
          <>
            {/* 5. 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#FFF8E6]/70 border border-[#F5B82E]/40 rounded-2xl p-5 space-y-1">
                <p className="text-xs font-semibold text-[#718078]">
                  YOUR SELLING PRICE
                </p>
                <p className="text-2xl font-bold text-[#123F2B]">
                  ₹{data.advisory.currentFarmerPrice}/kg
                </p>
                <p className="text-[11px] font-medium text-[#718078]">
                  {priceDiff >= 0
                    ? `₹${priceDiff} above market avg`
                    : `₹${Math.abs(priceDiff)} below market avg`}
                </p>
              </div>

              <div className="bg-[#F4F9F3] border border-[#4CAF50]/30 rounded-2xl p-5 space-y-1">
                <p className="text-xs font-semibold text-[#718078]">
                  MARKET AVERAGE
                </p>
                <p className="text-2xl font-bold text-[#105638]">
                  ₹{data.advisory.marketAverage}/kg
                </p>
                <p className="text-[11px] font-medium text-[#105638] flex items-center gap-1">
                  {data.advisory.trendDirection === "DOWN" ? (
                    <TrendingDown className="w-3.5 h-3.5 text-red-600" />
                  ) : (
                    <TrendingUp className="w-3.5 h-3.5 text-[#4CAF50]" />
                  )}
                  {data.advisory.trendPercent >= 0 ? "+" : ""}
                  {data.advisory.trendPercent}% over 7 days
                </p>
              </div>

              <div className="bg-white border border-[#E8EDE8] rounded-2xl p-5 space-y-1">
                <p className="text-xs font-semibold text-[#718078]">
                  MIN MARKET PRICE
                </p>
                <p className="text-2xl font-bold text-[#123F2B]">
                  ₹{data.advisory.marketMin}/kg
                </p>
                <p className="text-[11px] text-[#718078] truncate">
                  {data.advisory.minMandiName}
                </p>
              </div>

              <div className="bg-white border border-[#E8EDE8] rounded-2xl p-5 space-y-1">
                <p className="text-xs font-semibold text-[#718078]">
                  MAX MARKET PRICE
                </p>
                <p className="text-2xl font-bold text-[#123F2B]">
                  ₹{data.advisory.marketMax}/kg
                </p>
                <p className="text-[11px] text-[#718078] truncate">
                  {data.advisory.maxMandiName}
                </p>
              </div>
            </div>

            {/* 6. AI Price Assistant + 7. AI Price Prediction */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Prominent Forest-Green AI Price Assistant */}
              <div className="lg:col-span-2 bg-[#105638] text-white rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#F5B82E]" />
                    <h2 className="text-lg font-bold">AI Price Assistant</h2>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F5B82E] text-[#105638]">
                    Outlook: {data.advisory.trendDirection}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="bg-white/10 rounded-xl p-3.5">
                    <p className="text-[11px] text-white/75">
                      Recommended Price Range
                    </p>
                    <p className="text-xl font-bold text-[#F5B82E]">
                      ₹{data.advisory.suggestedMin}–₹
                      {data.advisory.suggestedMax}/kg
                    </p>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3.5">
                    <p className="text-[11px] text-white/75">
                      Suggested Negotiation Price
                    </p>
                    <p className="text-xl font-bold">
                      ₹{data.advisory.suggestedNegotiationPrice}/kg
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1 bg-white/10 rounded-xl p-3.5">
                    <p className="text-[11px] text-white/75">
                      Potential Extra Earnings
                    </p>
                    <p className="text-xl font-bold text-[#4CAF50]">
                      ₹
                      {data.advisory.potentialExtraEarnings.toLocaleString(
                        "en-IN"
                      )}
                    </p>
                    <p className="text-[10px] text-white/70">
                      for {quantity} {unit}
                    </p>
                  </div>
                </div>

                <div className="bg-white/10 border border-white/15 rounded-xl p-4 text-xs space-y-1.5">
                  <p className="font-bold text-[#F5B82E]">AI INSIGHT</p>
                  <p className="text-white/95 leading-relaxed">
                    {data.advisory.explanation}
                  </p>
                  <p className="text-[11px] text-white/70">
                    Advisory only — recommendations depend on actual mandi
                    arrivals and buyer demand.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Link href="/farmer/products">
                    <Button size="sm" variant="accent">
                      Sell Now
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      predictionSectionRef.current?.scrollIntoView({
                        behavior: "smooth",
                      })
                    }
                  >
                    Wait & Monitor
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      mandisSectionRef.current?.scrollIntoView({
                        behavior: "smooth",
                      })
                    }
                  >
                    Compare Mandis
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      alertsSectionRef.current?.scrollIntoView({
                        behavior: "smooth",
                      })
                    }
                  >
                    Set Price Alert
                  </Button>
                </div>
              </div>

              {/* 7. AI Price Prediction Card */}
              <div
                ref={predictionSectionRef}
                className="bg-white rounded-2xl border border-[#E8EDE8] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#123F2B]">
                    AI Price Prediction
                  </h2>
                  <Badge variant="neutral">
                    {data.prediction.forecastConfidence} Confidence
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#F4F9F3] border border-[#4CAF50]/30 rounded-xl p-3">
                    <span className="text-[#718078] block">After 7 Days</span>
                    <strong className="text-lg text-[#105638]">
                      ₹{data.prediction.expected7dPrice}/kg
                    </strong>
                  </div>
                  <div className="bg-[#F4F9F3] border border-[#E8EDE8] rounded-xl p-3">
                    <span className="text-[#718078] block">After 15 Days</span>
                    <strong className="text-lg text-[#123F2B]">
                      ₹{data.prediction.expected15dPrice}/kg
                    </strong>
                  </div>
                </div>

                <div className="h-40 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={visiblePredictionSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE8" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 10, fill: "#718078" }}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#718078" }}
                        unit="₹"
                      />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="historical"
                        name="Historical"
                        stroke="#105638"
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="predicted"
                        name="Predicted"
                        stroke={
                          data.prediction.marketTrend === "DOWN"
                            ? "#EF5350"
                            : "#4CAF50"
                        }
                        strokeDasharray="4 4"
                        strokeWidth={2.5}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* 8. Real Profit Calculator + 11. Smart Price Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#123F2B] flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-[#105638]" />
                    Real Profit Calculator
                  </h2>
                  <span
                    title="Net Revenue = Gross Revenue - (Transport + Packaging + Commission + Other Expenses)"
                    className="text-[#718078] cursor-help"
                  >
                    <HelpCircle className="w-4 h-4" />
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-[#718078] mb-1">Qty (kg)</label>
                    <input
                      type="number"
                      value={calcQty}
                      onChange={(e) => setCalcQty(e.target.value)}
                      className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[#718078] mb-1">
                      Price (₹/kg)
                    </label>
                    <input
                      type="number"
                      value={calcPrice}
                      onChange={(e) => setCalcPrice(e.target.value)}
                      className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[#718078] mb-1">
                      Transport (₹)
                    </label>
                    <input
                      type="number"
                      value={calcTransport}
                      onChange={(e) => setCalcTransport(e.target.value)}
                      className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[#718078] mb-1">
                      Packaging (₹)
                    </label>
                    <input
                      type="number"
                      value={calcPackaging}
                      onChange={(e) => setCalcPackaging(e.target.value)}
                      className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[#718078] mb-1">
                      Commission (%)
                    </label>
                    <input
                      type="number"
                      value={calcCommissionPct}
                      onChange={(e) => setCalcCommissionPct(e.target.value)}
                      className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[#718078] mb-1">
                      Other Costs (₹)
                    </label>
                    <input
                      type="number"
                      value={calcOther}
                      onChange={(e) => setCalcOther(e.target.value)}
                      className="w-full border border-[#E8EDE8] rounded-xl px-3 py-2"
                    />
                  </div>
                </div>

                <div className="bg-[#F4F9F3] border border-[#E8EDE8] rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-[#718078] block">Gross Revenue</span>
                    <strong className="text-sm text-[#123F2B]">
                      ₹{profitCalc.gross.toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#718078] block">Total Expenses</span>
                    <strong className="text-sm text-[#EF5350]">
                      ₹{profitCalc.totalExpenses.toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#718078] block">Net Revenue</span>
                    <strong className="text-sm text-[#105638]">
                      ₹{profitCalc.net.toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#718078] block">
                      Profit/kg ({profitCalc.marginPct}%)
                    </span>
                    <strong className="text-sm text-[#105638]">
                      ₹{profitCalc.perKg}
                    </strong>
                  </div>
                </div>
              </div>

              {/* 11. Smart Price Alerts */}
              <div
                ref={alertsSectionRef}
                className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4"
              >
                <h2 className="text-base font-bold text-[#123F2B] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#F5B82E]" />
                  Smart Price Alerts
                </h2>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAlertAction({
                      action: "ADD_ALERT",
                      productName: selectedProduct,
                      targetPrice: Number(alertTargetPrice),
                    });
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="number"
                    min={1}
                    required
                    value={alertTargetPrice}
                    onChange={(e) => setAlertTargetPrice(e.target.value)}
                    placeholder="Target ₹/kg"
                    className="w-32 border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm"
                  />
                  <Button type="submit" size="sm" loading={savingAlert}>
                    Create Price Alert
                  </Button>
                </form>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {data.advisory.bestMandi && (
                    <div className="bg-[#F4F9F3] border border-[#4CAF50]/30 rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 text-[#105638]">
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                      <span>
                        Better mandi opportunity:{" "}
                        <strong>{data.advisory.bestMandi.market.name}</strong>{" "}
                        offers ₹{data.advisory.bestMandi.avgPrice}/kg.
                      </span>
                    </div>
                  )}

                  {data.priceAlerts.map((al) => {
                    const enabled = al.enabled ?? true;
                    const reached =
                      enabled && (data.advisory.marketMax ?? 0) >= al.targetPrice;
                    return (
                      <div
                        key={al.id}
                        className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-[#123F2B]">
                            Notify when {al.productName} reaches ₹
                            {al.targetPrice}/kg
                          </p>
                          <p className="text-[11px] text-[#718078]">
                            {!enabled
                              ? "Notifications paused"
                              : reached
                              ? "Target price reached!"
                              : "Monitoring mandi rates"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleAlertAction({
                                action: "TOGGLE_ALERT",
                                id: al.id,
                              })
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                              enabled
                                ? "bg-[#EAF5EC] text-[#105638] border-[#4CAF50]/30"
                                : "bg-gray-100 text-gray-600 border-gray-200"
                            }`}
                          >
                            {enabled ? "On" : "Off"}
                          </button>
                          <button
                            type="button"
                            title="Edit target price"
                            onClick={() => {
                              const next = window.prompt(
                                "Enter new target price (₹/kg):",
                                String(al.targetPrice)
                              );
                              if (next && Number(next) > 0) {
                                handleAlertAction({
                                  action: "EDIT_ALERT",
                                  id: al.id,
                                  targetPrice: Number(next),
                                });
                              }
                            }}
                            className="p-1 text-[#123F2B] hover:bg-[#EAF5EC] rounded cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete alert"
                            onClick={() =>
                              handleAlertAction({
                                action: "DELETE_ALERT",
                                id: al.id,
                              })
                            }
                            className="p-1 text-[#EF5350] hover:bg-red-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 9. Historical Price Trend – Product (LineChart) */}
            <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#123F2B]">
                    Historical Price Trend – {data.selectedProduct}
                  </h2>
                  <p className="text-xs text-[#718078]">
                    Maximum, Average, and Minimum prices in INR
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-[#E8EDE8] p-0.5 bg-[#F8FAF8]">
                  {(["7d", "15d", "30d", "90d"] as const).map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setHistRange(tf)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        histRange === tf
                          ? "bg-[#105638] text-white"
                          : "text-[#718078]"
                      }`}
                    >
                      {tf.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.trendSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE8" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#718078" }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#718078" }}
                      unit="₹"
                    />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="maxPrice"
                      name="Maximum Price (₹)"
                      stroke="#105638"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="avgPrice"
                      name="Average Price (₹)"
                      stroke="#4CAF50"
                      strokeWidth={2.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="minPrice"
                      name="Minimum Price (₹)"
                      stroke="#F5B82E"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 10. Nearby Mandi Finder */}
            <div ref={mandisSectionRef} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {data.marketComparison.map((m) => {
                  const isBest =
                    data.advisory.bestMandi?.marketId === m.marketId;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-2xl border p-4 space-y-2 ${
                        isBest
                          ? "bg-[#F4F9F3] border-[#105638]"
                          : "bg-white border-[#E8EDE8]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#123F2B]">
                            {m.market.name}
                          </p>
                          <p className="text-[11px] text-[#718078] flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#4CAF50]" />
                            {m.market.district} • {m.distanceKm} km
                          </p>
                        </div>
                        {isBest && <Badge variant="success">Best Net</Badge>}
                      </div>
                      <div className="text-[11px] space-y-1 pt-1">
                        <div className="flex justify-between text-[#718078]">
                          <span>Mandi Price</span>
                          <strong className="text-[#123F2B]">
                            ₹{m.avgPrice}/kg
                          </strong>
                        </div>
                        <div className="flex justify-between text-[#718078]">
                          <span className="flex items-center gap-1">
                            <Truck className="w-3 h-3" /> Transport
                          </span>
                          <span>₹{m.estTransportCost}</span>
                        </div>
                        <div className="flex justify-between font-bold text-[#105638] border-t border-[#E8EDE8] pt-1">
                          <span>Net Realization</span>
                          <span>
                            ₹{m.netExpectedValue.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <MarketMap
                pins={data.marketComparison.map((m) => ({
                  id: m.marketId,
                  name: m.market.name,
                  type: "MARKET" as const,
                  district: m.market.district,
                  subtitle: `Avg ₹${m.avgPrice}/kg • ${m.distanceKm} km • Net ₹${m.netExpectedValue}`,
                  lat: m.market.latitude,
                  lng: m.market.longitude,
                }))}
              />
            </div>

            {/* 12. Full-Width 10-Column Market Comparison Table */}
            <div className="bg-white rounded-2xl border border-[#E8EDE8] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E8EDE8] flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#123F2B]">
                  Market-Wise Price Comparison
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl px-3 py-1.5">
                    <Search className="w-3.5 h-3.5 text-[#718078] mr-1.5" />
                    <input
                      type="text"
                      value={tableSearch}
                      onChange={(e) => {
                        setTableSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Search mandi..."
                      className="bg-transparent text-xs focus:outline-none w-36"
                    />
                  </div>
                  <select
                    value={tableSort}
                    onChange={(e) =>
                      setTableSort(
                        e.target.value as "avg_desc" | "net_desc" | "dist_asc"
                      )
                    }
                    className="border border-[#E8EDE8] rounded-xl px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="net_desc">Sort: Best Net Return</option>
                    <option value="avg_desc">Sort: Average Price</option>
                    <option value="dist_asc">Sort: Distance</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F5F8F4] text-[#123F2B] text-xs font-semibold uppercase border-b border-[#E8EDE8]">
                    <tr>
                      <th className="px-4 py-3.5">Mandi / Market</th>
                      <th className="px-4 py-3.5">District</th>
                      <th className="px-4 py-3.5">Min (₹/kg)</th>
                      <th className="px-4 py-3.5">Modal (₹/kg)</th>
                      <th className="px-4 py-3.5">Avg (₹/kg)</th>
                      <th className="px-4 py-3.5">Max (₹/kg)</th>
                      <th className="px-4 py-3.5">Change (7D)</th>
                      <th className="px-4 py-3.5">Source</th>
                      <th className="px-4 py-3.5">Last Updated</th>
                      <th className="px-4 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EDE8]">
                    {pagedRows.map((row) => (
                      <tr key={row.id} className="hover:bg-[#F8FAF8]">
                        <td className="px-4 py-3.5 font-semibold text-[#123F2B]">
                          {row.market.name}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#718078]">
                          {row.market.district}
                        </td>
                        <td className="px-4 py-3.5 text-[#718078]">
                          ₹{row.minPrice}
                        </td>
                        <td className="px-4 py-3.5 text-[#123F2B]">
                          ₹{row.modalPrice}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#105638]">
                          ₹{row.avgPrice}
                        </td>
                        <td className="px-4 py-3.5 text-[#718078]">
                          ₹{row.maxPrice}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold">
                          <span
                            className={
                              row.movementPct >= 0
                                ? "text-[#4CAF50]"
                                : "text-[#EF5350]"
                            }
                          >
                            {row.movementPct >= 0 ? "+" : ""}
                            {row.movementPct}%
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#718078]">
                          {row.sourceLabel}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#718078]">
                          {formatShortDate(row.recordedAt)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setDetailMandi(row)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#105638] hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="px-5 py-3 border-t border-[#E8EDE8] flex items-center justify-between text-xs text-[#718078]">
                  <span>
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Prev
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* 14. Connected FARMORA Modules */}
            <div className="bg-[#F4F9F3] border border-[#E8EDE8] rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-bold text-[#123F2B] uppercase tracking-wider">
                Connected FARMORA Workflow
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {[
                  {
                    name: "Demand Forecasting",
                    desc: "Understand expected demand",
                    href: "/farmer/demand-forecasting",
                    icon: LineChartIcon,
                  },
                  {
                    name: "Harvest Planner",
                    desc: "Plan harvest quantity",
                    href: `/farmer/harvest-planner?product=${encodeURIComponent(
                      selectedProduct
                    )}&qty=${quantity}`,
                    icon: CalendarClock,
                  },
                  {
                    name: "Buyer Offers",
                    desc: "Compare buyer offers",
                    href: "/farmer/offers",
                    icon: Handshake,
                  },
                  {
                    name: "Market Intelligence",
                    desc: "Best selling market",
                    href: "/farmer/market-intelligence",
                    icon: TrendingUp,
                    active: true,
                  },
                  {
                    name: "Revenue Insights",
                    desc: "Track actual earnings",
                    href: "/farmer/profit",
                    icon: PieChart,
                  },
                ].map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <Link
                      key={mod.name}
                      href={mod.href}
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                        mod.active
                          ? "bg-[#EAF5EC] border-[#105638]"
                          : "bg-white border-[#E8EDE8] hover:border-[#4CAF50]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="w-4 h-4 text-[#105638]" />
                        <ArrowRight className="w-3.5 h-3.5 text-[#718078]" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#123F2B]">
                          {mod.name}
                        </p>
                        <p className="text-[11px] text-[#718078]">{mod.desc}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Mandi Detail Modal */}
            {detailMandi && (
              <div className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl border border-[#E8EDE8] max-w-md w-full p-6 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between border-b border-[#E8EDE8] pb-3">
                    <h3 className="text-base font-bold text-[#123F2B]">
                      {detailMandi.market.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setDetailMandi(null)}
                      className="p-1 text-[#718078] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <p>
                      <strong>District:</strong> {detailMandi.market.district}
                    </p>
                    <p>
                      <strong>Distance:</strong> {detailMandi.distanceKm} km
                    </p>
                    <p>
                      <strong>Modal / Avg Price:</strong> ₹
                      {detailMandi.modalPrice}/kg (Min ₹{detailMandi.minPrice} –
                      Max ₹{detailMandi.maxPrice})
                    </p>
                    <p>
                      <strong>Estimated Transport:</strong> ₹
                      {detailMandi.estTransportCost}
                    </p>
                    <p className="text-sm font-bold text-[#105638]">
                      Net Realization: ₹
                      {detailMandi.netExpectedValue.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <Button
                    fullWidth
                    onClick={() => {
                      setCalcPrice(String(detailMandi.avgPrice));
                      setCalcTransport(String(detailMandi.estTransportCost));
                      setDetailMandi(null);
                    }}
                  >
                    Load into Profit Calculator
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </FarmerShell>
  );
}
