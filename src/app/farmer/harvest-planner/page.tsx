"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar as CalendarIcon,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  Pencil,
  Plus,
  Search,
  Sprout,
  Trash2,
  Truck,
  Users,
  X,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MetricCard } from "@/components/ui/MetricCard";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatShortDate } from "@/lib/format";

interface HarvestPlan {
  id: string;
  productId?: string | null;
  productName: string;
  cropVariety?: string | null;
  expectedDate: string;
  preOrderDeadline?: string | null;
  expectedQty: number;
  actualHarvestedQty?: number | null;
  unit: string;
  location: string;
  indicativePrice: number;
  notes?: string | null;
  imageUrl?: string | null;
  status: string;
  isPublished: boolean;
  transferredToInventory: boolean;
  interests: Array<{
    id: string;
    buyerName: string;
    requestedQty: number;
    message?: string | null;
    isPreOrder: boolean;
    createdAt: string;
  }>;
}

interface LogisticsEvent {
  id: string;
  bookingNumber: string;
  pickupDate: string;
  preferredTime: string;
  deliveryLocation: string;
  productSummary: string;
  status: string;
}

interface OfferEvent {
  id: string;
  offerNumber: string;
  buyerName: string;
  productName: string;
  requestedQty: number;
  unit: string;
  requiredDeliveryDate: string;
  expiresAt: string;
  status: string;
}

interface FarmerProduct {
  id: string;
  name: string;
  unit: string;
  stockQty: number;
}

interface CalendarEvent {
  id: string;
  dateIso: string;
  kind: "HARVEST" | "PICKUP" | "PREORDER";
  title: string;
  status: string;
  badgeClass: string;
  dotClass: string;
  harvestPlan?: HarvestPlan;
  pickup?: LogisticsEvent;
  offer?: OfferEvent;
}

const STATUSES = [
  "PLANNED",
  "GROWING",
  "APPROACHING_HARVEST",
  "READY_FOR_HARVEST",
  "HARVESTED",
  "DELAYED",
  "CANCELLED",
];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getEventStyle(kind: CalendarEvent["kind"], status: string) {
  if (kind === "PICKUP") {
    return {
      badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
      dotClass: "bg-teal-600",
    };
  }
  if (kind === "PREORDER") {
    return {
      badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
      dotClass: "bg-purple-600",
    };
  }
  switch (status) {
    case "PLANNED":
      return {
        badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
        dotClass: "bg-sky-500",
      };
    case "GROWING":
      return {
        badgeClass: "bg-[#EAF5EC] text-[#123F2B] border-[#4CAF50]/40",
        dotClass: "bg-[#4CAF50]",
      };
    case "APPROACHING_HARVEST":
      return {
        badgeClass: "bg-[#FFF7D6] text-[#8A5A00] border-[#FFC20E]/60",
        dotClass: "bg-[#FFC20E]",
      };
    case "READY_FOR_HARVEST":
      return {
        badgeClass: "bg-[#0F4D2E] text-white border-[#0F4D2E]",
        dotClass: "bg-[#0F4D2E]",
      };
    case "HARVESTED":
      return {
        badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
        dotClass: "bg-gray-500",
      };
    case "DELAYED":
      return {
        badgeClass: "bg-red-50 text-red-700 border-red-200",
        dotClass: "bg-red-500",
      };
    default:
      return {
        badgeClass: "bg-gray-100 text-gray-600 border-gray-200",
        dotClass: "bg-gray-400",
      };
  }
}

export default function HarvestPlannerPage() {
  const { user, loading: authLoading } = useAuth();
  const { language, t } = useLanguage();
  const locale = language === "ta" ? "ta-IN" : "en-IN";

  const [plans, setPlans] = useState<HarvestPlan[]>([]);
  const [pickups, setPickups] = useState<LogisticsEvent[]>([]);
  const [offers, setOffers] = useState<OfferEvent[]>([]);
  const [products, setProducts] = useState<FarmerProduct[]>([]);
  const [insights, setInsights] = useState({
    thisWeek: 0,
    nextWeek: 0,
    overdue: 0,
    readyForListing: 0,
    scheduledPickups: 0,
  });
  const [loading, setLoading] = useState(true);

  // Calendar state (Default: Month View)
  const [viewMode, setViewMode] = useState<"month" | "week" | "list">("month");
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDateIso, setSelectedDateIso] = useState(() =>
    toIsoDate(new Date())
  );

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [showPickups, setShowPickups] = useState(true);
  const [showPreorders, setShowPreorders] = useState(true);

  // Modals / Forms
  const [showForm, setShowForm] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Transfer-to-inventory confirmation state
  const [transferPlan, setTransferPlan] = useState<HarvestPlan | null>(null);
  const [actualQtyInput, setActualQtyInput] = useState("");
  const [targetProductId, setTargetProductId] = useState("");

  const [form, setForm] = useState({
    productName: "",
    cropVariety: "",
    productId: "",
    expectedDate: toIsoDate(new Date()),
    preOrderDeadline: "",
    expectedQty: "",
    unit: "kg",
    location: "",
    indicativePrice: "",
    status: "PLANNED",
    notes: "",
    imageUrl: "",
    isPublished: true,
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([
      fetch("/api/farmer/harvest-plans").then((r) => r.json()),
      fetch("/api/farmer/dashboard").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([hp, dash]) => {
        setPlans(hp.plans || []);
        setPickups(hp.logisticsBookings || []);
        setOffers(hp.offers || []);
        if (hp.insights) setInsights(hp.insights);
        setProducts(dash?.products || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "FARMER") {
      setLoading(false);
      return;
    }
    loadData();

    // Prefill from Demand Forecasting "Create Harvest Plan" link
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const prod = params.get("product");
      const qty = params.get("qty");
      if (prod) {
        setForm((f) => ({
          ...f,
          productName: prod,
          expectedQty: qty || f.expectedQty,
        }));
        setShowForm(true);
      }
    }
  }, [user, authLoading]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const uniqueLocations = useMemo(() => {
    return Array.from(new Set(plans.map((p) => p.location))).filter(Boolean);
  }, [plans]);

  // Build unified calendar events
  const allEvents = useMemo(() => {
    const events: CalendarEvent[] = [];

    for (const p of plans) {
      if (
        search.trim() &&
        !p.productName.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        continue;
      }
      if (statusFilter !== "all" && p.status !== statusFilter) continue;
      if (locationFilter !== "all" && p.location !== locationFilter) continue;

      const dateIso = toIsoDate(new Date(p.expectedDate));
      const style = getEventStyle("HARVEST", p.status);
      events.push({
        id: `hp-${p.id}`,
        dateIso,
        kind: "HARVEST",
        title: `${p.productName} (${p.expectedQty} ${p.unit})`,
        status: p.status,
        ...style,
        harvestPlan: p,
      });

      if (showPreorders && p.preOrderDeadline) {
        const preIso = toIsoDate(new Date(p.preOrderDeadline));
        const preStyle = getEventStyle("PREORDER", "DEADLINE");
        events.push({
          id: `pre-${p.id}`,
          dateIso: preIso,
          kind: "PREORDER",
          title: `Pre-order: ${p.productName}`,
          status: "PREORDER_DEADLINE",
          ...preStyle,
          harvestPlan: p,
        });
      }
    }

    if (showPickups) {
      for (const pk of pickups) {
        const pkIso = toIsoDate(new Date(pk.pickupDate));
        const style = getEventStyle("PICKUP", pk.status);
        events.push({
          id: `pk-${pk.id}`,
          dateIso: pkIso,
          kind: "PICKUP",
          title: `Pickup: ${pk.bookingNumber}`,
          status: pk.status,
          ...style,
          pickup: pk,
        });
      }
    }

    if (showPreorders) {
      for (const ofr of offers) {
        const ofrIso = toIsoDate(new Date(ofr.requiredDeliveryDate));
        const style = getEventStyle("PREORDER", ofr.status);
        events.push({
          id: `ofr-${ofr.id}`,
          dateIso: ofrIso,
          kind: "PREORDER",
          title: `Buyer Deal: ${ofr.buyerName}`,
          status: ofr.status,
          ...style,
          offer: ofr,
        });
      }
    }

    return events;
  }, [
    plans,
    pickups,
    offers,
    search,
    statusFilter,
    locationFilter,
    showPickups,
    showPreorders,
  ]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of allEvents) {
      const list = map.get(ev.dateIso) || [];
      list.push(ev);
      map.set(ev.dateIso, list);
    }
    return map;
  }, [allEvents]);

  // Month Grid (Monday -> Sunday)
  const monthDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7; // Mon=0..Sun=6
    const startDate = new Date(year, month, 1 - startOffset);

    const cells: Array<{ date: Date; iso: string; isCurrentMonth: boolean }> = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      cells.push({
        date: d,
        iso: toIsoDate(d),
        isCurrentMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [currentMonth]);

  // Week Grid around selectedDateIso
  const weekDays = useMemo(() => {
    const base = new Date(selectedDateIso + "T00:00:00");
    const offset = (base.getDay() + 6) % 7;
    const monday = new Date(base);
    monday.setDate(base.getDate() - offset);
    const days: Array<{ date: Date; iso: string }> = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push({ date: d, iso: toIsoDate(d) });
    }
    return days;
  }, [selectedDateIso]);

  const weekdayLabels = useMemo(() => {
    // Monday to Sunday localized
    const baseMonday = new Date(2026, 10, 23); // Nov 23 2026 is a Monday
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(baseMonday);
      d.setDate(baseMonday.getDate() + i);
      return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(d);
    });
  }, [locale]);

  const monthTitle = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(currentMonth);

  const todayIso = toIsoDate(new Date());
  const selectedEvents = eventsByDate.get(selectedDateIso) || [];

  const openAddForDate = (dateIso: string) => {
    setEditingPlanId(null);
    setError("");
    setForm({
      productName: "",
      cropVariety: "",
      productId: "",
      expectedDate: dateIso,
      preOrderDeadline: "",
      expectedQty: "",
      unit: "kg",
      location: "",
      indicativePrice: "",
      status: "PLANNED",
      notes: "",
      imageUrl: "",
      isPublished: true,
    });
    setShowForm(true);
  };

  const openEditPlan = (p: HarvestPlan) => {
    setEditingPlanId(p.id);
    setError("");
    setForm({
      productName: p.productName,
      cropVariety: p.cropVariety || "",
      productId: p.productId || "",
      expectedDate: toIsoDate(new Date(p.expectedDate)),
      preOrderDeadline: p.preOrderDeadline
        ? toIsoDate(new Date(p.preOrderDeadline))
        : "",
      expectedQty: String(p.expectedQty),
      unit: p.unit,
      location: p.location,
      indicativePrice: String(p.indicativePrice),
      status: p.status,
      notes: p.notes || "",
      imageUrl: p.imageUrl || "",
      isPublished: p.isPublished,
    });
    setShowForm(true);
  };

  const handleSaveForm = async (e: React.FormEvent, asDraft = false) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const payload = {
      ...form,
      productId: form.productId || null,
      preOrderDeadline: form.preOrderDeadline || null,
      expectedQty: Number(form.expectedQty),
      indicativePrice: Number(form.indicativePrice),
      isPublished: asDraft ? false : form.isPublished,
    };

    const res = await fetch("/api/farmer/harvest-plans", {
      method: editingPlanId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        editingPlanId ? { id: editingPlanId, ...payload } : payload
      ),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "Failed to save harvest plan");
      return;
    }
    setShowForm(false);
    setEditingPlanId(null);
    showToast(
      editingPlanId ? "Harvest plan updated." : "Harvest plan added to calendar."
    );
    loadData();
  };

  const updatePlanStatus = async (id: string, status: string) => {
    await fetch("/api/farmer/harvest-plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    showToast(`Status updated to ${status.replaceAll("_", " ")}.`);
    loadData();
  };

  const handleDeletePlan = async (p: HarvestPlan) => {
    if (!window.confirm(`Delete harvest plan "${p.productName}"?`)) return;
    await fetch(`/api/farmer/harvest-plans?id=${p.id}`, { method: "DELETE" });
    showToast("Harvest plan deleted.");
    loadData();
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferPlan) return;
    const prodId = targetProductId || transferPlan.productId || products[0]?.id;
    if (!prodId) return;
    setSaving(true);
    const res = await fetch("/api/farmer/harvest-plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: transferPlan.id,
        transferToProductId: prodId,
        actualHarvestedQty: Number(actualQtyInput),
      }),
    });
    setSaving(false);
    if (res.ok) {
      showToast(
        `Confirmed ${actualQtyInput} ${transferPlan.unit} and transferred to inventory!`
      );
      setTransferPlan(null);
      loadData();
    }
  };

  const upcomingCount = plans.filter(
    (p) => !["HARVESTED", "CANCELLED"].includes(p.status)
  ).length;
  const readyCount = plans.filter((p) => p.status === "READY_FOR_HARVEST").length;
  const totalInterest = plans.reduce(
    (s, p) => s + (p.interests?.length ?? 0),
    0
  );

  if (!authLoading && (!user || user.role !== "FARMER")) {
    return (
      <FarmerShell>
        <div className="bg-white rounded-2xl border border-[#E8EDE8] p-8 text-center space-y-4">
          <Sprout className="w-10 h-10 text-[#4CAF50] mx-auto" />
          <h1 className="text-xl font-bold text-[#123F2B]">
            Farmer Account Required
          </h1>
          <p className="text-sm text-[#718078]">
            Sign in with a Farmer account (e.g. demo <strong>siva@farmora.in</strong>)
            to access your Harvest Calendar.
          </p>
          <Link href="/login?redirect=/farmer/harvest-planner">
            <Button>Sign In as Farmer</Button>
          </Link>
        </div>
      </FarmerShell>
    );
  }

  return (
    <FarmerShell>
      <div className="space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#0F4D2E] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FFC20E]" />
            {toast}
          </div>
        )}

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E8EDE8]">
          <div>
            <h1 className="text-2xl font-bold text-[#123F2B]">
              {t("harvest_planner")}
            </h1>
            <p className="text-xs sm:text-sm text-[#718078] mt-1">
              Interactive agricultural calendar connecting harvest schedules,
              buyer pre-orders, pickups, and inventory
            </p>
          </div>
          <Button onClick={() => openAddForDate(selectedDateIso)}>
            <Plus className="w-4 h-4" /> {t("cal_add_harvest")}
          </Button>
        </div>

        {/* Smart Calendar Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Upcoming Harvests"
            value={upcomingCount}
            subtitle={`${insights.thisWeek} this week • ${insights.nextWeek} next week`}
            icon={<CalendarClock className="w-5 h-5" />}
          />
          <MetricCard
            title="Ready for Harvest"
            value={readyCount}
            subtitle={`${insights.readyForListing} ready for inventory`}
            icon={<Sprout className="w-5 h-5" />}
            accent="yellow"
          />
          <MetricCard
            title="Buyer Pre-orders"
            value={totalInterest}
            subtitle="Active buyer commitments"
            icon={<Users className="w-5 h-5" />}
          />
          <MetricCard
            title={t("cal_scheduled_pickups")}
            value={insights.scheduledPickups}
            subtitle={
              insights.overdue > 0
                ? `${insights.overdue} overdue harvest(s)`
                : "All harvests on schedule"
            }
            icon={<Truck className="w-5 h-5" />}
            accent="earth"
          />
        </div>

        {/* Insights & Filters Bar */}
        <div className="bg-white rounded-2xl border border-[#E8EDE8] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Navigation & Date Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Previous"
                onClick={() => {
                  if (viewMode === "week") {
                    const d = new Date(selectedDateIso + "T00:00:00");
                    d.setDate(d.getDate() - 7);
                    setSelectedDateIso(toIsoDate(d));
                  } else {
                    setCurrentMonth(
                      new Date(
                        currentMonth.getFullYear(),
                        currentMonth.getMonth() - 1,
                        1
                      )
                    );
                  }
                }}
                className="p-2 rounded-xl border border-[#E8EDE8] hover:bg-[#F5F8F4] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 text-[#123F2B]" />
              </button>
              <span className="text-sm font-bold text-[#123F2B] min-w-[140px] text-center capitalize">
                {monthTitle}
              </span>
              <button
                type="button"
                aria-label="Next"
                onClick={() => {
                  if (viewMode === "week") {
                    const d = new Date(selectedDateIso + "T00:00:00");
                    d.setDate(d.getDate() + 7);
                    setSelectedDateIso(toIsoDate(d));
                  } else {
                    setCurrentMonth(
                      new Date(
                        currentMonth.getFullYear(),
                        currentMonth.getMonth() + 1,
                        1
                      )
                    );
                  }
                }}
                className="p-2 rounded-xl border border-[#E8EDE8] hover:bg-[#F5F8F4] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 text-[#123F2B]" />
              </button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const now = new Date();
                  setCurrentMonth(
                    new Date(now.getFullYear(), now.getMonth(), 1)
                  );
                  setSelectedDateIso(toIsoDate(now));
                }}
              >
                {t("cal_today")}
              </Button>
              <input
                type="date"
                aria-label="Select date"
                value={selectedDateIso}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setSelectedDateIso(e.target.value);
                  const d = new Date(e.target.value + "T00:00:00");
                  setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                }}
                className="border border-[#E8EDE8] rounded-xl px-2.5 py-1.5 text-xs bg-white"
              />
            </div>

            {/* View Mode Tabs */}
            <div className="inline-flex rounded-xl border border-[#E8EDE8] p-0.5 bg-[#F8FAF8]">
              {(
                [
                  { id: "month", label: t("cal_month_view"), icon: CalendarIcon },
                  { id: "week", label: t("cal_week_view"), icon: Clock },
                  { id: "list", label: t("cal_list_view"), icon: List },
                ] as const
              ).map((v) => {
                const Icon = v.icon;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewMode(v.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      viewMode === v.id
                        ? "bg-[#0F4D2E] text-white"
                        : "text-[#718078] hover:text-[#123F2B]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {v.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#E8EDE8]">
            <div className="flex items-center bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl px-3 py-1.5 flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-[#718078] mr-2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by product..."
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-[#E8EDE8] rounded-xl px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll("_", " ")}
                </option>
              ))}
            </select>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="border border-[#E8EDE8] rounded-xl px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="all">All Locations</option>
              {uniqueLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs text-[#123F2B] bg-[#F8FAF8] border border-[#E8EDE8] px-2.5 py-1.5 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={showPickups}
                onChange={(e) => setShowPickups(e.target.checked)}
                className="accent-[#0F4D2E]"
              />
              Pickups
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs text-[#123F2B] bg-[#F8FAF8] border border-[#E8EDE8] px-2.5 py-1.5 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={showPreorders}
                onChange={(e) => setShowPreorders(e.target.checked)}
                className="accent-[#0F4D2E]"
              />
              Pre-orders
            </label>
          </div>

          {/* Accessible Color + Label Legend */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#718078]">
            {[
              { label: "Planned", color: "bg-sky-500" },
              { label: "Growing", color: "bg-[#4CAF50]" },
              { label: "Approaching", color: "bg-[#FFC20E]" },
              { label: "Ready", color: "bg-[#0F4D2E]" },
              { label: "Harvested", color: "bg-gray-500" },
              { label: "Delayed", color: "bg-red-500" },
              { label: "Pre-order", color: "bg-purple-600" },
              { label: "Pickup", color: "bg-teal-600" },
            ].map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        {/* Add / Edit Harvest Plan Modal/Card */}
        {showForm && (
          <form
            onSubmit={(e) => handleSaveForm(e, false)}
            className="bg-white rounded-2xl border-2 border-[#0F4D2E] p-6 space-y-4 shadow-md"
          >
            <div className="flex items-center justify-between border-b border-[#E8EDE8] pb-3">
              <h2 className="text-base font-bold text-[#123F2B]">
                {editingPlanId ? t("cal_edit_plan") : t("cal_add_harvest")}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-[#718078] cursor-pointer"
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
              <input
                type="text"
                required
                placeholder="Product Name *"
                value={form.productName}
                onChange={(e) =>
                  setForm({ ...form, productName: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Crop / Variety"
                value={form.cropVariety}
                onChange={(e) =>
                  setForm({ ...form, cropVariety: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2 text-sm"
              />
              <select
                value={form.productId}
                onChange={(e) =>
                  setForm({ ...form, productId: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2 text-sm bg-white"
              >
                <option value="">Link to Catalog Product (Optional)</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.unit})
                  </option>
                ))}
              </select>
              <div>
                <label className="block text-[11px] font-semibold text-[#718078] mb-0.5">
                  Expected Harvest Date *
                </label>
                <input
                  type="date"
                  required
                  value={form.expectedDate}
                  onChange={(e) =>
                    setForm({ ...form, expectedDate: e.target.value })
                  }
                  className="w-full border border-[#E8EDE8] rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2 items-end">
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="Expected Qty *"
                  value={form.expectedQty}
                  onChange={(e) =>
                    setForm({ ...form, expectedQty: e.target.value })
                  }
                  className="flex-1 border border-[#E8EDE8] rounded-xl px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Unit"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-20 border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <input
                type="number"
                required
                min={1}
                placeholder="Expected Price (₹) *"
                value={form.indicativePrice}
                onChange={(e) =>
                  setForm({ ...form, indicativePrice: e.target.value })
                }
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2 text-sm self-end"
              />
              <input
                type="text"
                required
                placeholder="Farm / Field Location *"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2 text-sm"
              />
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2 text-sm bg-white"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Harvest Notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="border border-[#E8EDE8] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8EDE8]">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#123F2B]">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) =>
                    setForm({ ...form, isPublished: e.target.checked })
                  }
                  className="accent-[#0F4D2E]"
                />
                Publish as &quot;Upcoming Harvest&quot; to Business Buyers
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  loading={saving}
                  onClick={(e) => handleSaveForm(e, true)}
                >
                  Save Draft
                </Button>
                <Button type="submit" loading={saving}>
                  {editingPlanId ? "Save Changes" : "Save Harvest Plan"}
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* Confirm Actual Harvest & Transfer Modal */}
        {transferPlan && (
          <form
            onSubmit={handleConfirmTransfer}
            className="bg-[#EAF5EC] border border-[#4CAF50] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#123F2B]">
                {t("cal_confirm_harvest")} — {transferPlan.productName}
              </h3>
              <button
                type="button"
                onClick={() => setTransferPlan(null)}
                className="text-xs text-[#718078] underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <p className="text-xs text-[#123F2B]">
              Expected quantity was{" "}
              <strong>
                {transferPlan.expectedQty} {transferPlan.unit}
              </strong>
              . Confirm the actual harvested quantity to add to active inventory:
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                required
                min={1}
                value={actualQtyInput}
                onChange={(e) => setActualQtyInput(e.target.value)}
                className="w-36 bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm"
                placeholder="Actual Qty"
              />
              <select
                value={targetProductId}
                onChange={(e) => setTargetProductId(e.target.value)}
                className="bg-white border border-[#E8EDE8] rounded-xl px-3 py-2 text-sm"
              >
                {products.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.name} (Current stock: {pr.stockQty})
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" loading={saving}>
                Confirm & Transfer to Inventory
              </Button>
            </div>
          </form>
        )}

        {/* Main Calendar + Interactive Selected-Date Side Panel */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <div className="xl:col-span-2 bg-white rounded-2xl border border-[#E8EDE8] overflow-hidden">
            {loading ? (
              <div className="p-8 space-y-3 animate-pulse">
                <div className="h-72 bg-[#F5F8F4] rounded-xl" />
              </div>
            ) : viewMode === "month" ? (
              <div>
                {/* Weekday Header */}
                <div className="grid grid-cols-7 bg-[#F5F8F4] border-b border-[#E8EDE8]">
                  {weekdayLabels.map((wd) => (
                    <div
                      key={wd}
                      className="py-2.5 text-center text-[11px] font-semibold text-[#123F2B] uppercase"
                    >
                      {wd}
                    </div>
                  ))}
                </div>

                {/* 6x7 Month Cells */}
                <div className="grid grid-cols-7 divide-x divide-y divide-[#E8EDE8]">
                  {monthDays.map((cell) => {
                    const dayEvents = eventsByDate.get(cell.iso) || [];
                    const isToday = cell.iso === todayIso;
                    const isSelected = cell.iso === selectedDateIso;

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => setSelectedDateIso(cell.iso)}
                        className={`min-h-[78px] sm:min-h-[104px] p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#EAF5EC]/80 ring-2 ring-inset ring-[#0F4D2E]"
                            : cell.isCurrentMonth
                            ? "bg-white hover:bg-[#F8FAF8]"
                            : "bg-[#F8FAF8]/60 text-[#718078]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span
                            className={`text-xs font-semibold w-6 h-6 rounded-full flex items-center justify-center ${
                              isToday
                                ? "bg-[#0F4D2E] text-white"
                                : cell.isCurrentMonth
                                ? "text-[#123F2B]"
                                : "text-[#718078]/60"
                            }`}
                          >
                            {cell.date.getDate()}
                          </span>
                          {dayEvents.length > 0 && (
                            <span className="sm:hidden w-2 h-2 rounded-full bg-[#4CAF50]" />
                          )}
                        </div>

                        <div className="hidden sm:block space-y-1 mt-1 w-full">
                          {dayEvents.slice(0, 2).map((ev) => (
                            <div
                              key={ev.id}
                              className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md border truncate flex items-center gap-1 ${ev.badgeClass}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${ev.dotClass}`}
                              />
                              <span className="truncate">{ev.title}</span>
                            </div>
                          ))}
                          {dayEvents.length > 2 && (
                            <p className="text-[10px] font-semibold text-[#0F4D2E] pl-1">
                              +{dayEvents.length - 2} {t("cal_more")}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : viewMode === "week" ? (
              <div className="divide-y divide-[#E8EDE8]">
                {weekDays.map((day) => {
                  const dayEvents = eventsByDate.get(day.iso) || [];
                  const isSelected = day.iso === selectedDateIso;
                  return (
                    <div
                      key={day.iso}
                      onClick={() => setSelectedDateIso(day.iso)}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${
                        isSelected ? "bg-[#EAF5EC]/60" : "hover:bg-[#F8FAF8]"
                      }`}
                    >
                      <div className="min-w-[130px]">
                        <p className="text-xs font-bold text-[#123F2B]">
                          {new Intl.DateTimeFormat(locale, {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          }).format(day.date)}
                        </p>
                      </div>
                      <div className="flex-1 flex flex-wrap gap-2">
                        {dayEvents.length === 0 ? (
                          <span className="text-xs text-[#718078]">
                            No scheduled events
                          </span>
                        ) : (
                          dayEvents.map((ev) => (
                            <span
                              key={ev.id}
                              className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${ev.badgeClass}`}
                            >
                              {ev.title}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="divide-y divide-[#E8EDE8]">
                {allEvents.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[#718078]">
                    No harvest or pickup events match your filters.
                  </p>
                ) : (
                  allEvents.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => setSelectedDateIso(ev.dateIso)}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-[#F8FAF8] cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#123F2B]">
                          {ev.title}
                        </p>
                        <p className="text-xs text-[#718078]">
                          {formatShortDate(ev.dateIso)} • {ev.kind}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium px-2.5 py-1 rounded-full border ${ev.badgeClass}`}
                      >
                        {ev.status.replaceAll("_", " ")}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Interactive Selected-Date Side Panel */}
          <div className="bg-white rounded-2xl border border-[#E8EDE8] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8EDE8] pb-3">
              <div>
                <p className="text-[11px] font-semibold text-[#718078] uppercase">
                  Selected Date
                </p>
                <h2 className="text-base font-bold text-[#123F2B]">
                  {new Intl.DateTimeFormat(locale, {
                    weekday: "short",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }).format(new Date(selectedDateIso + "T00:00:00"))}
                </h2>
              </div>
              <Button
                size="sm"
                onClick={() => openAddForDate(selectedDateIso)}
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </Button>
            </div>

            {selectedEvents.length === 0 ? (
              <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl p-6 text-center space-y-2">
                <CalendarClock className="w-7 h-7 text-[#4CAF50] mx-auto" />
                <p className="text-xs font-semibold text-[#123F2B]">
                  No activities on this date
                </p>
                <p className="text-[11px] text-[#718078]">
                  Click &quot;Add&quot; to schedule a harvest plan for{" "}
                  {selectedDateIso}.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedEvents.map((ev) => {
                  if (ev.kind === "PICKUP" && ev.pickup) {
                    return (
                      <div
                        key={ev.id}
                        className="bg-teal-50/50 border border-teal-200 rounded-xl p-3.5 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-teal-900 flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5" />{" "}
                            {ev.pickup.bookingNumber}
                          </span>
                          <Badge variant="neutral">
                            {ev.pickup.status.replaceAll("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-teal-900 font-medium">
                          {ev.pickup.productSummary}
                        </p>
                        <p className="text-teal-700">
                          {ev.pickup.preferredTime} → {ev.pickup.deliveryLocation}
                        </p>
                        <Link
                          href="/farmer/logistics"
                          className="inline-flex items-center gap-1 font-semibold text-[#0F4D2E] hover:underline pt-1"
                        >
                          Open Logistics <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    );
                  }

                  if (ev.kind === "PREORDER" && ev.offer) {
                    return (
                      <div
                        key={ev.id}
                        className="bg-purple-50/50 border border-purple-200 rounded-xl p-3.5 space-y-1 text-xs"
                      >
                        <p className="font-bold text-purple-900">
                          {ev.offer.offerNumber} — {ev.offer.buyerName}
                        </p>
                        <p className="text-purple-800">
                          {ev.offer.productName} ({ev.offer.requestedQty}{" "}
                          {ev.offer.unit})
                        </p>
                      </div>
                    );
                  }

                  const p = ev.harvestPlan;
                  if (!p) return null;
                  const committed = (p.interests || []).reduce(
                    (s, i) => s + i.requestedQty,
                    0
                  );
                  const remaining = Math.max(0, p.expectedQty - committed);

                  return (
                    <div
                      key={ev.id}
                      className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl p-4 space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#123F2B]">
                            {p.productName}
                          </p>
                          <p className="text-[#718078]">
                            {p.expectedQty} {p.unit} • ₹{p.indicativePrice}/
                            {p.unit} • {p.location}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${ev.badgeClass}`}
                        >
                          {p.status.replaceAll("_", " ")}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] bg-white border border-[#E8EDE8] rounded-lg px-2.5 py-1.5">
                        <span className="text-[#718078]">
                          Committed: <strong>{committed} {p.unit}</strong>
                        </span>
                        <span className="text-[#0F4D2E] font-semibold">
                          Remaining: {remaining} {p.unit}
                        </span>
                      </div>

                      {(p.interests || []).length > 0 && (
                        <div className="space-y-1">
                          {(p.interests || []).map((intr) => (
                            <p
                              key={intr.id}
                              className="text-[11px] text-[#123F2B] bg-white px-2.5 py-1 rounded border border-[#E8EDE8]"
                            >
                              • <strong>{intr.buyerName}</strong>:{" "}
                              {intr.requestedQty} {p.unit}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8EDE8]">
                        <select
                          value={p.status}
                          onChange={(e) =>
                            updatePlanStatus(p.id, e.target.value)
                          }
                          className="border border-[#E8EDE8] rounded-lg px-2 py-1 text-[11px] bg-white"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s.replaceAll("_", " ")}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditPlan(p)}
                            title={t("cal_edit_plan")}
                            className="p-1.5 rounded-lg border border-[#E8EDE8] bg-white hover:bg-[#EAF5EC] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#123F2B]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePlan(p)}
                            title={t("cal_delete_plan")}
                            className="p-1.5 rounded-lg border border-[#E8EDE8] bg-white hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
                          </button>
                        </div>
                      </div>

                      {!p.transferredToInventory && products.length > 0 && (
                        <Button
                          size="sm"
                          variant="secondary"
                          fullWidth
                          onClick={() => {
                            setTransferPlan(p);
                            setActualQtyInput(String(p.expectedQty));
                            setTargetProductId(p.productId || products[0].id);
                          }}
                        >
                          {t("cal_confirm_harvest")}
                        </Button>
                      )}

                      {p.transferredToInventory && (
                        <p className="text-[11px] font-semibold text-[#4CAF50] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed (
                          {p.actualHarvestedQty ?? p.expectedQty} {p.unit}) in
                          inventory
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Reminder Notice */}
            <div className="bg-[#F8FAF8] border border-[#E8EDE8] rounded-xl p-3 text-[11px] text-[#718078] flex items-start gap-2">
              <Bell className="w-3.5 h-3.5 text-[#4CAF50] shrink-0 mt-0.5" />
              <span>
                Smart reminders active for harvests due in 7d, 3d, tomorrow, and
                today, plus scheduled pickups.
              </span>
            </div>
          </div>
        </div>
      </div>
    </FarmerShell>
  );
}
