import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireRole } from "@/lib/auth";
import { computePriceSuggestion } from "@/lib/pricing-engine";
import { logAudit } from "@/lib/audit";

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();
    const { searchParams } = new URL(req.url);
    const product = searchParams.get("product") || "Farm Fresh Tomato";
    const district = searchParams.get("district") || "all";
    const farmerPriceParam = searchParams.get("farmerPrice");
    const grade = searchParams.get("grade") || "Grade A";
    const unit = searchParams.get("unit") || "kg";
    const quantity = Math.max(1, Number(searchParams.get("quantity") || "100"));

    const unitMultiplier = unit === "tonne" ? 1000 : unit === "quintal" ? 100 : 1;
    const gradeFactor = grade === "Organic" ? 1.08 : grade === "Grade B" ? 0.92 : 1.0;

    const markets = await prisma.market.findMany({
      where: {
        isActive: true,
        ...(district && district !== "all" ? { district } : {}),
      },
      orderBy: { name: "asc" },
    });

    const allTrackedProducts = await prisma.marketPrice.findMany({
      distinct: ["productName"],
      select: { productName: true, unit: true },
      orderBy: { productName: "asc" },
    });

    const marketIds = markets.map((m) => m.id);

    const prices = await prisma.marketPrice.findMany({
      where: {
        productName: product,
        ...(marketIds.length > 0 ? { marketId: { in: marketIds } } : {}),
      },
      include: { market: true },
      orderBy: { recordedAt: "asc" },
    });

    // Farm coordinates (fallback to Pollachi/Coimbatore)
    const farmLat = user?.farmerProfile?.latitude ?? 10.6609;
    const farmLng = user?.farmerProfile?.longitude ?? 77.0048;

    // Group prices by market to compute latest + movement
    const byMarket = new Map<string, typeof prices>();
    for (const row of prices) {
      const arr = byMarket.get(row.marketId) || [];
      arr.push(row);
      byMarket.set(row.marketId, arr);
    }

    const totalKg = quantity * unitMultiplier;

    const marketComparison = Array.from(byMarket.values()).map((rows) => {
      const latest = rows[rows.length - 1];
      const earliest = rows[0];
      const movementPct =
        earliest.avgPrice > 0
          ? Number(
              (
                ((latest.avgPrice - earliest.avgPrice) / earliest.avgPrice) *
                100
              ).toFixed(1)
            )
          : 0;
      const distKm = Math.max(
        4,
        haversineKm(farmLat, farmLng, latest.market.latitude, latest.market.longitude)
      );
      const estTransportCost = Math.round(120 + distKm * 12);
      const effectivePrice = Number((latest.avgPrice * gradeFactor).toFixed(1));
      const grossValue = Math.round(totalKg * effectivePrice);
      const netExpectedValue = grossValue - estTransportCost;

      return {
        id: latest.id,
        marketId: latest.market.id,
        minPrice: Math.round(latest.minPrice * gradeFactor),
        modalPrice: Math.round(latest.avgPrice * gradeFactor),
        avgPrice: Math.round(latest.avgPrice * gradeFactor),
        maxPrice: Math.round(latest.maxPrice * gradeFactor),
        unit: latest.unit,
        recordedAt: latest.recordedAt,
        sourceLabel: latest.sourceLabel,
        isVerifiedSource: latest.isVerifiedSource,
        movementPct,
        distanceKm: distKm,
        estTransportCost,
        netExpectedValue,
        market: latest.market,
      };
    });

    // Aggregate daily trend across selected markets
    const dailyMap = new Map<
      string,
      {
        date: string;
        minSum: number;
        avgSum: number;
        maxSum: number;
        count: number;
      }
    >();
    for (const row of prices) {
      const dateKey = new Date(row.recordedAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      const existing = dailyMap.get(dateKey) || {
        date: dateKey,
        minSum: 0,
        avgSum: 0,
        maxSum: 0,
        count: 0,
      };
      existing.minSum += row.minPrice * gradeFactor;
      existing.avgSum += row.avgPrice * gradeFactor;
      existing.maxSum += row.maxPrice * gradeFactor;
      existing.count += 1;
      dailyMap.set(dateKey, existing);
    }

    const trendSeries = Array.from(dailyMap.values()).map((d) => ({
      date: d.date,
      minPrice: Math.round(d.minSum / d.count),
      modalPrice: Math.round(d.avgSum / d.count),
      avgPrice: Math.round(d.avgSum / d.count),
      maxPrice: Math.round(d.maxSum / d.count),
    }));

    const farmerPrice = farmerPriceParam ? Number(farmerPriceParam) : 42;
    const suggestion = computePriceSuggestion(
      Number.isFinite(farmerPrice) && farmerPrice > 0 ? farmerPrice : 42,
      prices.map((p) => ({
        avgPrice: p.avgPrice * gradeFactor,
        minPrice: p.minPrice * gradeFactor,
        maxPrice: p.maxPrice * gradeFactor,
        recordedAt: p.recordedAt,
        marketName: p.market.name,
      }))
    );

    const bestMandi =
      marketComparison.length > 0
        ? [...marketComparison].sort(
            (a, b) => b.netExpectedValue - a.netExpectedValue
          )[0]
        : null;

    const minMandi =
      marketComparison.length > 0
        ? [...marketComparison].sort((a, b) => a.minPrice - b.minPrice)[0]
        : null;

    const maxMandi =
      marketComparison.length > 0
        ? [...marketComparison].sort((a, b) => b.maxPrice - a.maxPrice)[0]
        : null;

    const suggestedNegotiationPrice =
      suggestion.suggestedMax && suggestion.marketAverage
        ? Math.round((suggestion.marketAverage + suggestion.suggestedMax) / 2)
        : null;

    const potentialExtraEarnings =
      bestMandi && farmerPrice > 0
        ? Math.max(
            0,
            Math.round((bestMandi.avgPrice - farmerPrice) * totalKg)
          )
        : 0;

    let actionSignal:
      | "Sell now"
      | "Wait and monitor"
      | "Compare nearby mandis"
      | "Negotiate for a better price" = "Compare nearby mandis";
    if (suggestion.trendDirection === "UP" && suggestion.positioning === "BELOW_MARKET") {
      actionSignal = "Negotiate for a better price";
    } else if (suggestion.trendDirection === "UP") {
      actionSignal = "Wait and monitor";
    } else if (suggestion.positioning === "COMPETITIVE" || suggestion.positioning === "PREMIUM") {
      actionSignal = "Sell now";
    }

    // AI Price Prediction (7D, 15D & 30D advisory projection)
    const baseAvg = suggestion.marketAverage ?? farmerPrice;
    const weeklyRate = suggestion.trendPercent / 100;
    const expected7dPrice = Math.max(1, Math.round(baseAvg * (1 + weeklyRate)));
    const expected15dPrice = Math.max(
      1,
      Math.round(baseAvg * (1 + weeklyRate * 1.6))
    );
    const expected30dPrice = Math.max(
      1,
      Math.round(baseAvg * (1 + weeklyRate * 2.2))
    );
    const forecastConfidence =
      prices.length >= 16 ? "High" : prices.length >= 6 ? "Moderate" : "Low";

    const predictionSeries = [
      ...trendSeries.map((t) => ({
        date: t.date,
        historical: t.avgPrice,
        predicted: null as number | null,
      })),
      ...(trendSeries.length > 0
        ? [
            {
              date: "+7D Est.",
              historical: null as number | null,
              predicted: expected7dPrice,
            },
            {
              date: "+15D Est.",
              historical: null as number | null,
              predicted: expected15dPrice,
            },
            {
              date: "+30D Est.",
              historical: null as number | null,
              predicted: expected30dPrice,
            },
          ]
        : []),
    ];

    // Load Farmer's saved price alerts
    let priceAlerts: Array<{
      id: string;
      productName: string;
      targetPrice: number;
      enabled: boolean;
      createdAt: string;
    }> = [];
    if (user) {
      const setting = await prisma.platformSetting.findUnique({
        where: { key: `price_alerts_${user.id}` },
      });
      if (setting) {
        try {
          priceAlerts = JSON.parse(setting.valueJson);
        } catch {
          priceAlerts = [];
        }
      }
    }

    const lastUpdated =
      prices.length > 0 ? prices[prices.length - 1].recordedAt : null;
    const isVerifiedSource =
      prices.length > 0 ? prices[prices.length - 1].isVerifiedSource : false;
    const sourceLabel =
      prices.length > 0
        ? prices[prices.length - 1].sourceLabel
        : "No market source connected";

    return NextResponse.json({
      markets,
      trackedProducts: allTrackedProducts,
      selectedProduct: product,
      marketComparison,
      trendSeries,
      predictionSeries,
      prediction: {
        expected7dPrice,
        expected15dPrice,
        expected30dPrice,
        forecastConfidence,
        marketTrend: suggestion.trendDirection,
      },
      advisory: {
        ...suggestion,
        suggestedNegotiationPrice,
        bestMandi,
        minMandiName: minMandi?.market.name || "—",
        maxMandiName: maxMandi?.market.name || "—",
        potentialExtraEarnings,
        actionSignal,
      },
      suggestion,
      priceAlerts,
      metadata: {
        lastUpdated,
        isVerifiedSource,
        sourceLabel,
      },
    });
  } catch (error) {
    console.error("Market intelligence error:", error);
    return NextResponse.json(
      { error: "Failed to load market intelligence" },
      { status: 500 }
    );
  }
}

const createMarketPriceSchema = z.object({
  marketId: z.string().min(1),
  productName: z.string().min(2),
  unit: z.string().default("1 kg"),
  minPrice: z.coerce.number().positive(),
  avgPrice: z.coerce.number().positive(),
  maxPrice: z.coerce.number().positive(),
  sourceLabel: z.string().default("Admin Verified Mandi Update"),
  isVerifiedSource: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Farmer creating, toggling, editing, or deleting a Smart Price Alert
  if (
    body.action === "ADD_ALERT" ||
    body.action === "DELETE_ALERT" ||
    body.action === "TOGGLE_ALERT" ||
    body.action === "EDIT_ALERT"
  ) {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const key = `price_alerts_${user.id}`;
    const existing = await prisma.platformSetting.findUnique({ where: { key } });
    let alerts: Array<{
      id: string;
      productName: string;
      targetPrice: number;
      enabled: boolean;
      createdAt: string;
    }> = [];
    if (existing) {
      try {
        alerts = JSON.parse(existing.valueJson);
      } catch {
        alerts = [];
      }
    }

    if (body.action === "DELETE_ALERT") {
      alerts = alerts.filter((a) => a.id !== body.id);
    } else if (body.action === "TOGGLE_ALERT") {
      alerts = alerts.map((a) =>
        a.id === body.id ? { ...a, enabled: !(a.enabled ?? true) } : a
      );
    } else if (body.action === "EDIT_ALERT") {
      const nextPrice = Number(body.targetPrice);
      if (Number.isFinite(nextPrice) && nextPrice > 0) {
        alerts = alerts.map((a) =>
          a.id === body.id ? { ...a, targetPrice: nextPrice } : a
        );
      }
    } else {
      const targetPrice = Number(body.targetPrice);
      if (!body.productName || !Number.isFinite(targetPrice) || targetPrice <= 0) {
        return NextResponse.json(
          { error: "Valid productName and targetPrice are required" },
          { status: 400 }
        );
      }
      alerts.unshift({
        id: `pa-${Date.now().toString(36)}`,
        productName: String(body.productName),
        targetPrice,
        enabled: true,
        createdAt: new Date().toISOString(),
      });
    }

    await prisma.platformSetting.upsert({
      where: { key },
      create: { key, valueJson: JSON.stringify(alerts) },
      update: { valueJson: JSON.stringify(alerts) },
    });

    return NextResponse.json({ priceAlerts: alerts }, { status: 201 });
  }

  // Admin adding verified market price
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const parsed = createMarketPriceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid market price data" },
        { status: 400 }
      );
    }

    const row = await prisma.marketPrice.create({
      data: parsed.data,
      include: { market: true },
    });

    await logAudit({
      actorId: auth.user.id,
      action: "MARKET_PRICE_ADDED",
      entityType: "MARKET_PRICE",
      entityId: row.id,
      details: { productName: row.productName, avgPrice: row.avgPrice },
    });

    return NextResponse.json({ marketPrice: row }, { status: 201 });
  } catch (error) {
    console.error("Add market price error:", error);
    return NextResponse.json(
      { error: "Failed to add market price" },
      { status: 500 }
    );
  }
}
