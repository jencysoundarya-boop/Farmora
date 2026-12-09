import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { computePriceSuggestion } from "@/lib/pricing-engine";

export async function GET() {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const farmer = auth.user.farmerProfile;
  if (!farmer) {
    return NextResponse.json({ error: "Farmer profile missing" }, { status: 404 });
  }

  const [products, orderItems, notifications, harvestPlans, pendingOffersCount] =
    await Promise.all([
      prisma.product.findMany({
        where: { farmerId: farmer.id },
        include: { category: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.orderItem.findMany({
        where: { farmerId: farmer.id },
        include: {
          order: {
            include: {
              buyer: { select: { name: true, role: true } },
              address: true,
            },
          },
        },
        orderBy: { order: { createdAt: "desc" } },
      }),
      prisma.notification.findMany({
        where: { userId: auth.user.id },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.harvestPlan.findMany({
        where: {
          farmerId: farmer.id,
          status: { notIn: ["HARVESTED", "CANCELLED"] },
        },
        include: {
          _count: { select: { interests: true } },
        },
        orderBy: { expectedDate: "asc" },
        take: 3,
      }),
      prisma.buyerOffer.count({
        where: {
          farmerId: farmer.id,
          status: { in: ["NEW", "COUNTERED_BY_BUYER"] },
        },
      }),
    ]);

  const activeListings = products.filter((p) => p.status === "ACTIVE").length;
  const pausedListings = products.filter((p) => p.status === "PAUSED").length;
  const lowStockProducts = products.filter(
    (p) => p.stockQty <= p.lowStockThreshold && p.status !== "PAUSED"
  );

  // Deduplicate orders belonging to this farmer
  const uniqueOrdersMap = new Map<
    string,
    {
      id: string;
      orderNumber: string;
      buyerName: string;
      buyerType: string;
      createdAt: Date;
      deliverySlot: string;
      paymentStatus: string;
      fulfillmentStatus: string;
      farmerAmount: number;
      itemsCount: number;
      productsCount: number;
    }
  >();

  for (const item of orderItems) {
    const existing = uniqueOrdersMap.get(item.orderId);
    if (existing) {
      existing.farmerAmount += item.lineTotal;
      existing.itemsCount += item.quantity;
      existing.productsCount += 1;
    } else {
      uniqueOrdersMap.set(item.orderId, {
        id: item.order.id,
        orderNumber: item.order.orderNumber,
        buyerName: item.order.buyer.name,
        buyerType: item.order.buyer.role,
        createdAt: item.order.createdAt,
        deliverySlot: item.order.deliverySlot,
        paymentStatus: item.order.paymentStatus,
        fulfillmentStatus: item.order.fulfillmentStatus,
        farmerAmount: item.lineTotal,
        itemsCount: item.quantity,
        productsCount: 1,
      });
    }
  }

  const orders = Array.from(uniqueOrdersMap.values());
  const activeOrders = orders.filter(
    (o) =>
      o.fulfillmentStatus !== "DELIVERED" &&
      o.fulfillmentStatus !== "CANCELLED"
  ).length;
  const newOrders = orders.filter((o) => o.fulfillmentStatus === "PLACED").length;
  const completedOrders = orders.filter(
    (o) => o.fulfillmentStatus === "DELIVERED"
  ).length;

  const nonCancelledItems = orderItems.filter(
    (i) => i.order.fulfillmentStatus !== "CANCELLED"
  );

  const totalSales = nonCancelledItems.reduce((sum, i) => sum + i.lineTotal, 0);

  const now = new Date();
  const thisMonthSales = nonCancelledItems
    .filter((i) => {
      const d = new Date(i.order.createdAt);
      return (
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear()
      );
    })
    .reduce((sum, i) => sum + i.lineTotal, 0);

  const settledEarnings = nonCancelledItems
    .filter(
      (i) =>
        i.order.fulfillmentStatus === "DELIVERED" &&
        i.order.paymentStatus === "PAID"
    )
    .reduce((sum, i) => sum + i.lineTotal, 0);

  const pendingEarnings = nonCancelledItems
    .filter((i) => i.order.fulfillmentStatus !== "DELIVERED")
    .reduce((sum, i) => sum + i.lineTotal, 0);

  // Build real daily sales series from actual order records
  const dailySalesMap = new Map<
    string,
    { date: string; iso: string; revenue: number; orders: Set<string> }
  >();
  for (const item of nonCancelledItems) {
    const d = new Date(item.order.createdAt);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
    const entry = dailySalesMap.get(iso) || {
      date: label,
      iso,
      revenue: 0,
      orders: new Set<string>(),
    };
    entry.revenue += item.lineTotal;
    entry.orders.add(item.orderId);
    dailySalesMap.set(iso, entry);
  }

  const salesSeries = Array.from(dailySalesMap.values())
    .sort((a, b) => a.iso.localeCompare(b.iso))
    .map((d) => ({
      date: d.date,
      iso: d.iso,
      revenue: Math.round(d.revenue),
      orders: d.orders.size,
    }));

  // Real Market Snapshot for Farmer's primary product
  const primaryProduct = products[0];
  let marketSnapshot: {
    available: boolean;
    productName: string;
    unit: string;
    marketAverage: number | null;
    suggestedMin: number | null;
    suggestedMax: number | null;
    trendPercent: number;
    trendDirection: string;
    lastUpdated: Date | null;
    sourceLabel: string;
    isVerifiedSource: boolean;
  } | null = null;

  if (primaryProduct) {
    const mPrices = await prisma.marketPrice.findMany({
      where: { productName: primaryProduct.name },
      include: { market: true },
      orderBy: { recordedAt: "asc" },
    });
    if (mPrices.length > 0) {
      const suggestion = computePriceSuggestion(
        primaryProduct.price,
        mPrices.map((p) => ({
          avgPrice: p.avgPrice,
          minPrice: p.minPrice,
          maxPrice: p.maxPrice,
          recordedAt: p.recordedAt,
          marketName: p.market.name,
        }))
      );
      const latest = mPrices[mPrices.length - 1];
      marketSnapshot = {
        available: suggestion.available,
        productName: primaryProduct.name,
        unit: primaryProduct.unit,
        marketAverage: suggestion.marketAverage,
        suggestedMin: suggestion.suggestedMin,
        suggestedMax: suggestion.suggestedMax,
        trendPercent: suggestion.trendPercent,
        trendDirection: suggestion.trendDirection,
        lastUpdated: latest.recordedAt,
        sourceLabel: latest.sourceLabel,
        isVerifiedSource: latest.isVerifiedSource,
      };
    }
  }

  // Real, data-backed Smart Business Insights
  const smartInsights: Array<{
    id: string;
    type: "warning" | "info" | "action";
    message: string;
    href: string;
  }> = [];

  if (newOrders > 0) {
    smartInsights.push({
      id: "new-orders",
      type: "action",
      message: `You have ${newOrders} new order(s) awaiting confirmation.`,
      href: "/farmer/orders",
    });
  }
  if (pendingOffersCount > 0) {
    smartInsights.push({
      id: "pending-offers",
      type: "info",
      message: `${pendingOffersCount} B2B buyer offer(s) need your response.`,
      href: "/farmer/offers",
    });
  }
  if (lowStockProducts.length > 0) {
    smartInsights.push({
      id: "low-stock",
      type: "warning",
      message: `${lowStockProducts.length} product(s) are below your low-stock threshold (${lowStockProducts
        .map((p) => p.name)
        .slice(0, 2)
        .join(", ")}).`,
      href: "/farmer/products",
    });
  }
  if (harvestPlans.length > 0) {
    const nextHp = harvestPlans[0];
    smartInsights.push({
      id: "upcoming-harvest",
      type: "info",
      message: `Next harvest: ${nextHp.productName} (${nextHp.expectedQty} ${nextHp.unit}) scheduled for ${new Date(
        nextHp.expectedDate
      ).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.`,
      href: "/farmer/harvest-planner",
    });
  }

  return NextResponse.json({
    farmer,
    metrics: {
      totalProducts: products.length,
      activeListings,
      pausedListings,
      activeOrders,
      newOrders,
      completedOrders,
      totalOrders: orders.filter((o) => o.fulfillmentStatus !== "CANCELLED")
        .length,
      totalSales,
      thisMonthSales,
      settledEarnings,
      pendingEarnings,
      lowStockCount: lowStockProducts.length,
    },
    salesSeries,
    recentOrders: orders.slice(0, 5),
    lowStockProducts,
    upcomingHarvests: harvestPlans,
    marketSnapshot,
    smartInsights,
    products,
    orderItems,
    notifications,
  });
}
