import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user?.farmerProfile) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.status }
    );
  }

  const farmerId = auth.user.farmerProfile.id;
  const { searchParams } = new URL(req.url);
  const horizonDays = Number(searchParams.get("days") || "15");
  const district = searchParams.get("district") || "all";
  const selectedProduct = searchParams.get("product") || "all";

  const [
    farmerProducts,
    allActiveProducts,
    orderItems,
    offers,
    interests,
    harvestPlans,
    marketPrices,
  ] = await Promise.all([
    prisma.product.findMany({
      where: { farmerId },
      include: { category: true },
    }),
    prisma.product.findMany({
      where: {
        status: "ACTIVE",
        ...(district !== "all" ? { farmer: { district } } : {}),
      },
      include: {
        category: true,
        farmer: { select: { district: true, farmName: true } },
      },
    }),
    prisma.orderItem.findMany({
      where: {
        order: {
          fulfillmentStatus: { not: "CANCELLED" },
          ...(district !== "all" ? { address: { district } } : {}),
        },
      },
      include: {
        order: {
          select: {
            createdAt: true,
            buyerType: true,
            address: { select: { district: true } },
          },
        },
        farmer: { select: { district: true } },
        product: { select: { name: true, unit: true, category: true } },
      },
    }),
    prisma.buyerOffer.findMany({
      where: { status: { not: "REJECTED" } },
      select: {
        productName: true,
        requestedQty: true,
        requiredDeliveryDate: true,
        createdAt: true,
      },
    }),
    prisma.buyerInterest.findMany({
      include: {
        harvestPlan: {
          select: { productName: true, location: true, expectedDate: true },
        },
      },
    }),
    prisma.harvestPlan.findMany({
      where: { farmerId, status: { notIn: ["HARVESTED", "CANCELLED"] } },
    }),
    prisma.marketPrice.findMany({
      orderBy: { recordedAt: "asc" },
    }),
  ]);

  const farmerStockMap = new Map<string, number>();
  const farmerPriceMap = new Map<string, number>();
  for (const fp of farmerProducts) {
    farmerStockMap.set(fp.name, fp.stockQty);
    farmerPriceMap.set(fp.name, fp.price);
  }

  const plannedHarvestMap = new Map<string, number>();
  for (const hp of harvestPlans) {
    plannedHarvestMap.set(
      hp.productName,
      (plannedHarvestMap.get(hp.productName) || 0) + hp.expectedQty
    );
  }

  // Market price stats per product
  const marketPriceMap = new Map<
    string,
    { current: number; earliest: number; isVerified: boolean; source: string }
  >();
  for (const mp of marketPrices) {
    const existing = marketPriceMap.get(mp.productName);
    if (!existing) {
      marketPriceMap.set(mp.productName, {
        current: mp.avgPrice,
        earliest: mp.avgPrice,
        isVerified: mp.isVerifiedSource,
        source: mp.sourceLabel,
      });
    } else {
      existing.current = mp.avgPrice;
      existing.isVerified = mp.isVerifiedSource;
      existing.source = mp.sourceLabel;
    }
  }

  // Aggregate real historical demand & district distribution
  const demandMap = new Map<
    string,
    {
      productName: string;
      unit: string;
      category: string;
      historicalQty: number;
      offerQty: number;
      interestQty: number;
      orderCount: number;
    }
  >();

  const districtMap = new Map<
    string,
    { district: string; historicalQty: number; orders: number }
  >();

  for (const item of orderItems) {
    const key = item.productNameSnapshot;
    const cur = demandMap.get(key) || {
      productName: key,
      unit: item.unitSnapshot,
      category: item.product.category.name,
      historicalQty: 0,
      offerQty: 0,
      interestQty: 0,
      orderCount: 0,
    };
    cur.historicalQty += item.quantity;
    cur.orderCount += 1;
    demandMap.set(key, cur);

    const dist =
      item.order.address?.district || item.farmer.district || "Coimbatore";
    const dCur = districtMap.get(dist) || {
      district: dist,
      historicalQty: 0,
      orders: 0,
    };
    dCur.historicalQty += item.quantity;
    dCur.orders += 1;
    districtMap.set(dist, dCur);
  }

  for (const ofr of offers) {
    const cur = demandMap.get(ofr.productName);
    if (cur) cur.offerQty += ofr.requestedQty;
  }

  for (const intr of interests) {
    const cur = demandMap.get(intr.harvestPlan.productName);
    if (cur) cur.interestQty += intr.requestedQty;
  }

  const horizonFactor =
    horizonDays === 7 ? 0.5 : horizonDays === 30 ? 1.8 : 1.0;

  const forecasts = Array.from(demandMap.values()).map((d) => {
    const baseSignal = d.historicalQty + d.offerQty * 0.6 + d.interestQty * 0.4;
    const predictedQty = Math.round(baseSignal * horizonFactor);
    const availableStock = farmerStockMap.get(d.productName) ?? 0;
    const plannedHarvest = plannedHarvestMap.get(d.productName) ?? 0;
    const recommendedHarvestQty = Math.max(
      0,
      predictedQty - availableStock - plannedHarvest
    );

    const riskStatus: "SHORTAGE_RISK" | "SURPLUS_RISK" | "BALANCED" =
      availableStock + plannedHarvest < predictedQty
        ? "SHORTAGE_RISK"
        : availableStock > predictedQty * 1.4 && predictedQty > 0
        ? "SURPLUS_RISK"
        : "BALANCED";

    const trend: "INCREASING" | "STABLE" | "DECLINING" =
      d.offerQty > 0 || d.interestQty > 0
        ? "INCREASING"
        : d.historicalQty >= 10
        ? "STABLE"
        : "DECLINING";

    const confidence =
      d.orderCount >= 3 ? "High" : d.orderCount >= 1 ? "Moderate" : "Low";

    const mp = marketPriceMap.get(d.productName);
    const currentPrice =
      mp?.current ?? farmerPriceMap.get(d.productName) ?? 40;
    const priceDeltaPct =
      mp && mp.earliest > 0
        ? Number((((mp.current - mp.earliest) / mp.earliest) * 100).toFixed(1))
        : trend === "INCREASING"
        ? 5.0
        : 0;
    const predictedPrice = Math.max(
      1,
      Math.round(currentPrice * (1 + priceDeltaPct / 100))
    );
    const estimatedRevenue = predictedQty * predictedPrice;

    const explanation = `Projected ${predictedQty} ${d.unit} over ${horizonDays} days based on ${d.historicalQty} ${d.unit} historical orders (${d.orderCount} order(s)), ${d.offerQty} ${d.unit} in B2B buyer offers, and ${d.interestQty} ${d.unit} in pre-order interest.`;

    const totalSignal = Math.max(1, d.historicalQty + d.offerQty + d.interestQty);
    const drivers = [
      {
        label: "Historical Orders",
        pct: Math.round((d.historicalQty / totalSignal) * 100),
      },
      {
        label: "B2B Buyer Offers",
        pct: Math.round((d.offerQty / totalSignal) * 100),
      },
      {
        label: "Pre-order Interest",
        pct: Math.max(
          0,
          100 -
            Math.round((d.historicalQty / totalSignal) * 100) -
            Math.round((d.offerQty / totalSignal) * 100)
        ),
      },
    ];

    const confidencePct = Math.min(
      95,
      Math.max(45, 50 + d.orderCount * 12 + (d.offerQty > 0 ? 10 : 0))
    );

    return {
      ...d,
      predictedQty,
      availableStock,
      plannedHarvest,
      recommendedHarvestQty,
      riskStatus,
      trend,
      confidence,
      confidencePct,
      drivers,
      demandLevel:
        predictedQty >= 40 ? "High" : predictedQty >= 15 ? "Medium" : "Low",
      currentPrice,
      predictedPrice,
      priceDeltaPct,
      estimatedRevenue,
      isVerifiedPrice: mp?.isVerified ?? false,
      priceSource: mp?.source ?? "Farmer Catalog / Dev Seed Reference",
      explanation,
    };
  });

  const filteredForecasts =
    selectedProduct !== "all"
      ? forecasts.filter((f) => f.productName === selectedProduct)
      : forecasts;

  // Build Daily Demand Forecast Calendar (35 days for monthly calendar coverage)
  const today = new Date();
  const dailyCalendar = Array.from({ length: 35 }).map((_, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() + idx);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
    const weekday = d.toLocaleDateString("en-IN", { weekday: "short" });

    // Weight distribution slightly higher on weekends/harvest-offer dates
    const dayWeight = d.getDay() === 0 || d.getDay() === 6 ? 1.25 : 0.95;

    const crops = filteredForecasts.map((f) => {
      const dailyAvg = Math.max(1, Math.round((f.predictedQty / horizonDays) * dayWeight));
      return {
        productName: f.productName,
        unit: f.unit,
        qty: dailyAvg,
        trend: f.trend,
      };
    });

    const totalQty = crops.reduce((s, c) => s + c.qty, 0);
    const dominantTrend: "INCREASING" | "STABLE" | "DECLINING" = crops.some(
      (c) => c.trend === "INCREASING"
    )
      ? "INCREASING"
      : crops.some((c) => c.trend === "DECLINING")
      ? "DECLINING"
      : "STABLE";

    return {
      dateIso: iso,
      label,
      weekday,
      totalQty,
      trend: dominantTrend,
      crops,
    };
  });

  // Smart Demand Alerts
  const alerts: Array<{
    id: string;
    severity: "high" | "warning" | "info";
    title: string;
    message: string;
    actionLabel: string;
    href: string;
  }> = [];

  for (const f of filteredForecasts) {
    if (f.riskStatus === "SHORTAGE_RISK" && f.recommendedHarvestQty > 0) {
      alerts.push({
        id: `shortage-${f.productName}`,
        severity: "high",
        title: `Shortage Risk: ${f.productName}`,
        message: `Projected ${horizonDays}d demand (${f.predictedQty} ${f.unit}) exceeds current stock (${f.availableStock} ${f.unit}). Recommend planning +${f.recommendedHarvestQty} ${f.unit}.`,
        actionLabel: "Create Harvest Plan",
        href: `/farmer/harvest-planner?product=${encodeURIComponent(
          f.productName
        )}&qty=${f.recommendedHarvestQty}`,
      });
    } else if (f.riskStatus === "SURPLUS_RISK") {
      alerts.push({
        id: `surplus-${f.productName}`,
        severity: "warning",
        title: `Unsold Stock Risk: ${f.productName}`,
        message: `Available stock (${f.availableStock} ${f.unit}) is above projected ${horizonDays}d demand (${f.predictedQty} ${f.unit}). Consider B2B bulk offers.`,
        actionLabel: "View Buyer Offers",
        href: "/farmer/offers",
      });
    }
    if (f.trend === "INCREASING") {
      alerts.push({
        id: `surge-${f.productName}`,
        severity: "info",
        title: `Rising Demand: ${f.productName}`,
        message: `Active B2B offers & buyer interest indicate upward demand momentum.`,
        actionLabel: "Check Market Prices",
        href: "/farmer/market-intelligence",
      });
    }
  }

  const districtComparison = Array.from(districtMap.values()).map((d) => ({
    district: d.district,
    historicalQty: d.historicalQty,
    projectedQty: Math.round(d.historicalQty * horizonFactor),
    orders: d.orders,
  }));

  const priceChartSeries = filteredForecasts.map((f) => ({
    productName: f.productName,
    currentPrice: f.currentPrice,
    predictedPrice: f.predictedPrice,
    estimatedRevenue: f.estimatedRevenue,
  }));

  // Daily price trend series for Market Price Intelligence LineChart
  const primaryPriceName =
    selectedProduct !== "all"
      ? selectedProduct
      : filteredForecasts[0]?.productName || "Farm Fresh Tomato";
  const matchingPrices = marketPrices.filter(
    (m) => m.productName === primaryPriceName
  );
  const priceTrendMap = new Map<
    string,
    { date: string; sum: number; count: number }
  >();
  for (const mp of matchingPrices) {
    const label = new Date(mp.recordedAt).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
    const cur = priceTrendMap.get(label) || { date: label, sum: 0, count: 0 };
    cur.sum += mp.avgPrice;
    cur.count += 1;
    priceTrendMap.set(label, cur);
  }
  const priceTrendLine = Array.from(priceTrendMap.values()).map((p) => ({
    date: p.date,
    price: Math.round(p.sum / p.count),
  }));

  const topProduct = filteredForecasts[0]?.productName || null;

  return NextResponse.json({
    horizonDays,
    district,
    sufficientData: filteredForecasts.length > 0,
    insufficientMessage:
      filteredForecasts.length === 0
        ? "Not enough historical data to generate a reliable forecast."
        : null,
    summary: {
      totalPredictedQty: filteredForecasts.reduce(
        (s, f) => s + f.predictedQty,
        0
      ),
      estimatedTotalRevenue: filteredForecasts.reduce(
        (s, f) => s + f.estimatedRevenue,
        0
      ),
      shortageCount: filteredForecasts.filter(
        (f) => f.riskStatus === "SHORTAGE_RISK"
      ).length,
      surplusCount: filteredForecasts.filter(
        (f) => f.riskStatus === "SURPLUS_RISK"
      ).length,
      highDemandCount: filteredForecasts.filter(
        (f) => f.demandLevel === "High"
      ).length,
      increasingCount: filteredForecasts.filter(
        (f) => f.trend === "INCREASING"
      ).length,
      decliningCount: filteredForecasts.filter(
        (f) => f.trend === "DECLINING"
      ).length,
      topProduct,
    },
    forecasts: filteredForecasts,
    dailyCalendar,
    districtComparison,
    priceChartSeries,
    priceTrendLine,
    alerts: alerts.slice(0, 6),
    allProductNames: allActiveProducts.map((p) => p.name),
    dataBasisNote:
      "Forecasts combine actual marketplace orders, B2B offers, harvest pre-orders, and development sample market prices.",
  });
}
