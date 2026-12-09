"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Handshake,
  IndianRupee,
  LineChart as LineChartIcon,
  MapPin,
  PieChart,
  Plus,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface ForecastItem {
  productName: string;
  unit: string;
  category: string;
  historicalQty: number;
  offerQty: number;
  interestQty: number;
  predictedQty: number;
  availableStock: number;
  plannedHarvest: number;
  recommendedHarvestQty: number;
  riskStatus: "SHORTAGE_RISK" | "SURPLUS_RISK" | "BALANCED";
  trend: "INCREASING" | "STABLE" | "DECLINING";
  confidence: string;
  confidencePct: number;
  drivers: Array<{ label: string; pct: number }>;
  demandLevel: string;
  currentPrice: number;
  predictedPrice: number;
  priceDeltaPct: number;
  estimatedRevenue: number;
  isVerifiedPrice: boolean;
  priceSource: string;
  explanation: string;
}

interface DailyCalendarDay {
  dateIso: string;
  label: string;
  weekday: string;
  totalQty: number;
  trend: "INCREASING" | "STABLE" | "DECLINING";
  crops: Array<{
    productName: string;
    unit: string;
    qty: number;
    trend: "INCREASING" | "STABLE" | "DECLINING";
  }>;
}

interface ForecastResponse {
  horizonDays: number;
  sufficientData: boolean;
  insufficientMessage: string | null;
  summary: {
    totalPredictedQty: number;
    estimatedTotalRevenue: number;
    shortageCount: number;
    surplusCount: number;
    highDemandCount: number;
    increasingCount: number;
    decliningCount: number;
    topProduct: string | null;
  };
  forecasts: ForecastItem[];
  dailyCalendar: DailyCalendarDay[];
  districtComparison: Array<{
    district: string;
    historicalQty: number;
    projectedQty: number;
    orders: number;
  }>;
  priceChartSeries: Array<{
    productName: string;
    currentPrice: number;
    predictedPrice: number;
    estimatedRevenue: number;
  }>;
  priceTrendLine: Array<{ date: string; price: number }>;
  alerts: Array<{
    id: string;
    severity: "high" | "warning" | "info";
    title: string;
    message: string;
    actionLabel: string;
    href: string;
  }>;
  allProductNames: string[];
  dataBasisNote: string;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function DemandForecastingPage() {
  const { language } = useLanguage();
  const locale = language === "ta" ? "ta-IN" : "en-IN";

  const [data, setData] = useState<ForecastResponse | null>(null);
  const [days, setDays] = useState<7 | 15 | 30>(15);
  const [district, setDistrict] = useState("all");
  const [product, setProduct] = useState("all");
  const [showAllAlerts, setShowAllAlerts] = useState(false);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayIso, setSelectedDayIso] = useState(() =>
    toIsoDate(new Date())
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      days: String(days),
      district,
      product,
    });
    fetch(`/api/farmer/demand-forecast?${params.toString()}`)
      .then((r) => r.json())
      .then((d: ForecastResponse) => setData(d))
      .finally(() => setLoading(false));
  }, [days, district, product]);

  const calendarMap = useMemo(() => {
    const map = new Map<string, DailyCalendarDay>();
    for (const d of data?.dailyCalendar || []) {
      map.set(d.dateIso, d);
    }
    return map;
  }, [data]);

  const monthDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(year, month, 1 - offset);
    const cells: Array<{ date: Date; iso: string; inMonth: boolean }> = [];
    for (let i = 0; i < 35; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      cells.push({
        date: d,
        iso: toIsoDate(d),
        inMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [currentMonth]);

  const monthTitle = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(currentMonth);

  const selectedDay = calendarMap.get(selectedDayIso) || null;
  const focusForecast = data?.forecasts?.[0] || null;
  const visibleAlerts = showAllAlerts
    ? data?.alerts || []
    : (data?.alerts || []).slice(0, 3);

  return (
    <FarmerShell>
      <div className="space-y-6">
        {/* 3. Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E8EDE8]">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-[#123F2B]">
                Demand Forecasting – What Buyers Will Need
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EAF5EC] text-[#0F4D2E] border border-[#4CAF50]/30">
                <Sparkles className="w-3 h-3 text-[#4CAF50]" />
                AI Powered
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#718078] mt-1">
              Understand future demand, plan your harvest, and sell at the best
              time with AI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs font-medium text-[#123F2B]">
              <Calendar className="w-4 h-4 text-[#0F4D2E]" />
              <select
                aria-label="Forecast period"
                value={days}
                onChange={(e) => setDays(Number(e.target.value) as 7 | 15 | 30)}
                className="bg-transparent focus:outline-none cursor-pointer font-semibold"
              >
                <option value={7}>Next 7 Days</option>
                <option value={15}>Next 15 Days</option>
                <option value={30}>Next 30 Days</option>
              </select>
            </div>

            <select
              aria-label="Filter by product"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              className="border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs bg-white font-medium text-[#123F2B]"
            >
              <option value="all">All Products</option>
              {(data?.allProductNames || []).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="border border-[#E8EDE8] rounded-xl px-3 py-2 text-xs bg-white font-medium text-[#123F2B]"
            >
              <option value="all">All Districts</option>
              <option value="Coimbatore">Coimbatore</option>
              <option value="Thanjavur">Thanjavur</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 bg-[#F5F8F4] rounded-2xl" />
              ))}
            </div>
            <div className="h-72 bg-[#F5F8F4] rounded-2xl" />
          </div>
        ) : !data || !data.sufficientData ? (
          <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-2xl p-8 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-[#6B4E2E] mx-auto" />
            <h3 className="font-bold text-[#123F2B]">
              {data?.insufficientMessage ||
                "Not enough historical data to generate a reliable forecast."}
            </h3>
            <p className="text-xs text-[#718078] max-w-md mx-auto">
              Select &quot;All Products&quot; or &quot;All Districts&quot; to inspect crops with
              recorded order history.
            </p>
          </div>
        ) : (
          <>
            {/* 4. Top KPI Cards (Subtle Pastel Tints) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#EAF5EC]/60 border border-[#4CAF50]/30 rounded-2xl p-5 flex flex-col justify-between">
                <div className="flex items-start justify-between">
                  <p className="text-xs font-semibold text-[#123F2B]">
                    Predicted Demand
                  </p>
                  <TrendingUp className="w-4 h-4 text-[#0F4D2E]" />
                </div>
                <p className="text-2xl font-bold text-[#0F4D2E] mt-2">
                  {data.summary.totalPredictedQty} units
                </p>
                <p className="text-[11px] text-[#718078] mt-1">
                  {data.summary.increasingCount} increasing • Next {days} days
                </p>
              </div>

              <div className="bg-white border border-[#E8EDE8] rounded-2xl p-5 flex flex-col justify-between">
                <div className="flex items-start justify-between">
                  <p className="text-xs font-semibold text-[#123F2B]">
                    High-Demand Products
                  </p>
                  <Sparkles className="w-4 h-4 text-[#4CAF50]" />
                </div>
                <p className="text-2xl font-bold text-[#123F2B] mt-2">
                  {data.summary.highDemandCount}
                </p>
                <p className="text-[11px] text-[#718078] mt-1 truncate">
                  Top: {data.summary.topProduct || "—"}
                </p>
              </div>

              <div className="bg-[#FFF8E6]/70 border border-[#FFC20E]/40 rounded-2xl p-5 flex flex-col justify-between">
                <div className="flex items-start justify-between">
                  <p className="text-xs font-semibold text-[#123F2B]">
                    Potential Revenue
                  </p>
                  <IndianRupee className="w-4 h-4 text-[#6B4E2E]" />
                </div>
                <p className="text-2xl font-bold text-[#123F2B] mt-2">
                  ₹{data.summary.estimatedTotalRevenue.toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-[#718078] mt-1">
                  Estimated for {days}-day horizon
                </p>
              </div>

              <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 flex flex-col justify-between">
                <div className="flex items-start justify-between">
                  <p className="text-xs font-semibold text-[#123F2B]">
                    Demand Alerts
                  </p>
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-bold text-[#123F2B] mt-2">
                  {data.alerts.length}
                </p>
                <p className="text-[11px] text-[#718078] mt-1">
                  {data.summary.shortageCount} shortage •{" "}
                  {data.summary.surplusCount} surplus
                </p>
              </div>
            </div>

            {/* 5. Historical vs Predicted Demand Bar Chart */}
            <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#123F2B]">
                    Historical vs Predicted Demand
                  </h2>
                  <p className="text-xs text-[#718078]">
                    Light green: historical order volume • Forest green:
                    predicted {days}-day demand
                  </p>
                </div>
                <Badge variant="neutral">Sample + Order Data</Badge>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.forecasts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE8" />
                    <XAxis
                      dataKey="productName"
                      tick={{ fontSize: 11, fill: "#718078" }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#718078" }} />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="historicalQty"
                      name="Historical Qty"
                      fill="#A5D6A7"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="predictedQty"
                      name={`Predicted (${days}D)`}
                      fill="#0F4D2E"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 6. Daily Demand Forecast Calendar + 7. AI Forecast Explanation */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Interactive Monthly Calendar */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E8EDE8] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#123F2B]">
                      Daily Demand Forecast Calendar
                    </h2>
                    <div className="flex items-center gap-3 text-[11px] text-[#718078] mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#4CAF50]" />
                        Increasing
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        Moderate
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-red-500" />
                        Declining
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous month"
                      onClick={() =>
                        setCurrentMonth(
                          new Date(
                            currentMonth.getFullYear(),
                            currentMonth.getMonth() - 1,
                            1
                          )
                        )
                      }
                      className="p-1.5 rounded-lg border border-[#E8EDE8] hover:bg-[#F5F8F4] cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 text-[#123F2B]" />
                    </button>
                    <span className="text-xs font-bold text-[#123F2B] min-w-[115px] text-center">
                      {monthTitle}
                    </span>
                    <button
                      type="button"
                      aria-label="Next month"
                      onClick={() =>
                        setCurrentMonth(
                          new Date(
                            currentMonth.getFullYear(),
                            currentMonth.getMonth() + 1,
                            1
                          )
                        )
                      }
                      className="p-1.5 rounded-lg border border-[#E8EDE8] hover:bg-[#F5F8F4] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4 text-[#123F2B]" />
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[420px] grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#718078] pb-1">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                      (w) => (
                        <div key={w}>{w}</div>
                      )
                    )}
                    {monthDays.map((cell) => {
                      const info = calendarMap.get(cell.iso);
                      const selected = cell.iso === selectedDayIso;
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          onClick={() => setSelectedDayIso(cell.iso)}
                          className={`p-2 rounded-xl border text-left flex flex-col justify-between min-h-[58px] transition-colors cursor-pointer ${
                            selected
                              ? "border-[#0F4D2E] bg-[#EAF5EC] ring-1 ring-[#0F4D2E]"
                              : cell.inMonth
                              ? "border-[#E8EDE8] bg-white hover:bg-[#F8FAF8]"
                              : "border-transparent bg-[#F8FAF8]/50 text-[#718078]/50"
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-xs font-semibold text-[#123F2B]">
                              {cell.date.getDate()}
                            </span>
                            {info && (
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  info.trend === "INCREASING"
                                    ? "bg-[#4CAF50]"
                                    : info.trend === "DECLINING"
                                    ? "bg-red-500"
                                    : "bg-amber-400"
                                }`}
                              />
                            )}
                          </div>
                          {info && (
                            <span className="text-[10px] font-semibold text-[#0F4D2E]">
                              {info.totalQty}u
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Date Detail Strip */}
                <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  {selectedDay ? (
                    <>
                      <div>
                        <p className="font-bold text-[#123F2B]">
                          {selectedDay.label} ({selectedDay.weekday}) —{" "}
                          {selectedDay.totalQty} units projected
                        </p>
                        <p className="text-[#718078] mt-0.5">
                          Top demand:{" "}
                          <strong>
                            {selectedDay.crops[0]?.productName} (
                            {selectedDay.crops[0]?.qty}{" "}
                            {selectedDay.crops[0]?.unit})
                          </strong>
                        </p>
                      </div>
                      <Badge
                        variant={
                          selectedDay.trend === "INCREASING"
                            ? "success"
                            : selectedDay.trend === "DECLINING"
                            ? "out_of_stock"
                            : "warning"
                        }
                      >
                        {selectedDay.trend}
                      </Badge>
                    </>
                  ) : (
                    <p className="text-[#718078]">
                      Select a highlighted date within the next 35 days to view
                      its daily forecast breakdown.
                    </p>
                  )}
                </div>
              </div>

              {/* 7. AI Forecast Explanation Panel */}
              <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#123F2B] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#4CAF50]" />
                    AI Forecast Explanation
                  </h2>
                </div>

                {focusForecast && (
                  <>
                    <div className="bg-[#EAF5EC]/70 border border-[#4CAF50]/30 rounded-xl p-3.5">
                      <p className="text-sm font-bold text-[#0F4D2E]">
                        {focusForecast.productName} demand is{" "}
                        {focusForecast.trend.toLowerCase()}.
                      </p>
                      <p className="text-xs text-[#123F2B] mt-1 leading-relaxed">
                        {focusForecast.explanation}
                      </p>
                    </div>

                    {/* Top Demand Drivers */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#718078] uppercase tracking-wider">
                        Top Demand Drivers
                      </p>
                      {focusForecast.drivers.map((drv) => (
                        <div key={drv.label} className="space-y-1 text-xs">
                          <div className="flex justify-between font-medium text-[#123F2B]">
                            <span>{drv.label}</span>
                            <span>{drv.pct}%</span>
                          </div>
                          <div className="h-2 bg-[#F5F8F4] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0F4D2E] rounded-full"
                              style={{ width: `${drv.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Forecast Confidence */}
                    <div className="pt-3 border-t border-[#E8EDE8] space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#123F2B]">
                          Forecast Confidence
                        </span>
                        <span className="font-bold text-[#0F4D2E]">
                          {focusForecast.confidencePct}% (
                          {focusForecast.confidence})
                        </span>
                      </div>
                      <div className="h-2.5 bg-[#F5F8F4] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#4CAF50] rounded-full"
                          style={{ width: `${focusForecast.confidencePct}%` }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* 8. Harvest Recommendation + 9. Market Price Intelligence */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Harvest Recommendation */}
              <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#123F2B]">
                    Harvest Quantity Recommendation
                  </h2>
                  <p className="text-xs text-[#718078]">
                    Inventory vs {days}-day predicted demand
                  </p>
                </div>

                <div className="space-y-3">
                  {data.forecasts.map((f) => (
                    <div
                      key={f.productName}
                      className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#123F2B]">
                          {f.productName}
                        </p>
                        <Badge
                          variant={
                            f.riskStatus === "SHORTAGE_RISK"
                              ? "out_of_stock"
                              : f.riskStatus === "SURPLUS_RISK"
                              ? "warning"
                              : "success"
                          }
                        >
                          {f.riskStatus.replace("_", " ")}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-[#718078] block">
                            Available
                          </span>
                          <strong className="text-[#123F2B]">
                            {f.availableStock} {f.unit}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#718078] block">
                            Predicted
                          </span>
                          <strong className="text-[#0F4D2E]">
                            {f.predictedQty} {f.unit}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#718078] block">
                            Suggested Add
                          </span>
                          <strong className="text-[#123F2B]">
                            {f.recommendedHarvestQty > 0
                              ? `+${f.recommendedHarvestQty} ${f.unit}`
                              : "0"}
                          </strong>
                        </div>
                      </div>

                      <Link
                        href={`/farmer/harvest-planner?product=${encodeURIComponent(
                          f.productName
                        )}&qty=${Math.max(10, f.recommendedHarvestQty)}`}
                        className="block"
                      >
                        <Button size="sm" fullWidth>
                          <Plus className="w-3.5 h-3.5" /> Create Harvest Plan
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* Market Price Intelligence (Line Chart) */}
              <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-[#123F2B]">
                      Market Price Intelligence
                    </h2>
                    <p className="text-xs text-[#718078]">
                      Price movement & revenue projection (Dev Sample Rates)
                    </p>
                  </div>
                </div>

                {focusForecast && (
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl p-3">
                      <span className="text-[#718078] block">
                        Current Price
                      </span>
                      <strong className="text-base text-[#123F2B]">
                        ₹{focusForecast.currentPrice}/{focusForecast.unit}
                      </strong>
                    </div>
                    <div className="bg-[#EAF5EC]/70 border border-[#4CAF50]/30 rounded-xl p-3">
                      <span className="text-[#718078] block">
                        Predicted Price
                      </span>
                      <strong className="text-base text-[#0F4D2E]">
                        ₹{focusForecast.predictedPrice}/{focusForecast.unit}
                      </strong>
                    </div>
                    <div className="bg-[#FFF8E6]/70 border border-[#FFC20E]/40 rounded-xl p-3">
                      <span className="text-[#718078] block">Movement</span>
                      <strong className="text-base text-[#123F2B]">
                        {focusForecast.priceDeltaPct >= 0 ? "+" : ""}
                        {focusForecast.priceDeltaPct}%
                      </strong>
                    </div>
                  </div>
                )}

                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.priceTrendLine}>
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
                      <Line
                        type="monotone"
                        dataKey="price"
                        name="Market Price (₹)"
                        stroke="#0F4D2E"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: "#0F4D2E" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* 10. Smart Demand Alerts + 11. District Demand Comparison (Horizontal BarChart) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Smart Demand Alerts */}
              <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#123F2B] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#FFC20E]" />
                    Smart Demand Alerts
                  </h2>
                  {data.alerts.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllAlerts((v) => !v)}
                      className="text-xs font-semibold text-[#0F4D2E] hover:underline cursor-pointer"
                    >
                      {showAllAlerts ? "Show Less" : "View All Alerts"}
                    </button>
                  )}
                </div>
                <div className="space-y-2.5">
                  {visibleAlerts.map((al) => (
                    <div
                      key={al.id}
                      className={`rounded-xl border p-3.5 text-xs flex items-start justify-between gap-3 ${
                        al.severity === "high"
                          ? "bg-red-50/70 border-red-200"
                          : al.severity === "warning"
                          ? "bg-[#FFF7D6]/70 border-[#FFC20E]/50"
                          : "bg-[#EAF5EC]/70 border-[#4CAF50]/30"
                      }`}
                    >
                      <div>
                        <p className="font-bold text-[#123F2B]">{al.title}</p>
                        <p className="text-[#718078] mt-0.5">{al.message}</p>
                      </div>
                      <Link
                        href={al.href}
                        className="shrink-0 font-semibold text-[#0F4D2E] hover:underline"
                      >
                        {al.actionLabel} →
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* District Demand Comparison (Horizontal BarChart) */}
              <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#123F2B] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#4CAF50]" />
                    District Demand Comparison
                  </h2>
                  <p className="text-xs text-[#718078]">
                    Where to sell: demand comparison across districts
                  </p>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={data.districtComparison}
                      margin={{ left: 10, right: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE8" />
                      <XAxis
                        type="number"
                        tick={{ fontSize: 11, fill: "#718078" }}
                      />
                      <YAxis
                        type="category"
                        dataKey="district"
                        width={90}
                        tick={{ fontSize: 11, fill: "#123F2B" }}
                      />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="historicalQty"
                        name="Historical"
                        fill="#A5D6A7"
                        radius={[0, 6, 6, 0]}
                      />
                      <Bar
                        dataKey="projectedQty"
                        name={`Projected (${days}D)`}
                        fill="#0F4D2E"
                        radius={[0, 6, 6, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* 12. Connected FARMORA Workflow */}
            <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-bold text-[#123F2B] uppercase tracking-wider">
                Connected FARMORA Workflow
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {[
                  {
                    name: "Demand Forecasting",
                    desc: "Predict buyer needs",
                    href: "/farmer/demand-forecasting",
                    icon: LineChartIcon,
                    active: true,
                  },
                  {
                    name: "Harvest Planner",
                    desc: "Schedule upcoming yields",
                    href: "/farmer/harvest-planner",
                    icon: CalendarClock,
                  },
                  {
                    name: "Buyer Offers",
                    desc: "Negotiate B2B bulk deals",
                    href: "/farmer/offers",
                    icon: Handshake,
                  },
                  {
                    name: "Market Intelligence",
                    desc: "Compare regional mandis",
                    href: "/farmer/market-intelligence",
                    icon: TrendingUp,
                  },
                  {
                    name: "Revenue Insights",
                    desc: "Track real net profit",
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
                          ? "bg-[#EAF5EC] border-[#0F4D2E] text-[#0F4D2E]"
                          : "bg-white border-[#E8EDE8] hover:border-[#4CAF50]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="w-4 h-4 text-[#0F4D2E]" />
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
          </>
        )}
      </div>
    </FarmerShell>
  );
}
