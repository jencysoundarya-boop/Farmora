import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [
    totalCustomers,
    totalFarmers,
    totalBusinessBuyers,
    totalProducts,
    pendingProductsCount,
    orders,
    users,
    products,
    markets,
    auditLogs,
    settings,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.user.count({ where: { role: "FARMER" } }),
    prisma.user.count({ where: { role: "BUSINESS_BUYER" } }),
    prisma.product.count(),
    prisma.product.count({ where: { status: "PENDING_APPROVAL" } }),
    prisma.order.findMany({
      include: {
        buyer: { select: { name: true, role: true, email: true } },
        items: true,
        payment: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        farmerProfile: true,
        businessBuyerProfile: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      include: {
        category: true,
        farmer: { select: { id: true, farmName: true, district: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.market.findMany({
      include: {
        _count: { select: { marketPrices: true } },
      },
    }),
    prisma.auditLog.findMany({
      include: { actor: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.platformSetting.findMany(),
  ]);

  const totalRevenue = orders
    .filter((o) => o.fulfillmentStatus !== "CANCELLED")
    .reduce((sum, o) => sum + o.total, 0);

  const pendingVerifications = users.filter(
    (u) => u.role === "FARMER" && u.farmerProfile?.verificationStatus === "PENDING"
  ).length;

  // Revenue by category for analytics chart
  const categoryRevenueMap = new Map<string, number>();
  for (const prod of products) {
    categoryRevenueMap.set(prod.category.name, categoryRevenueMap.get(prod.category.name) || 0);
  }
  const orderItems = await prisma.orderItem.findMany({
    include: { product: { include: { category: true } } },
  });
  for (const item of orderItems) {
    const catName = item.product.category.name;
    categoryRevenueMap.set(catName, (categoryRevenueMap.get(catName) || 0) + item.lineTotal);
  }

  const revenueByCategory = Array.from(categoryRevenueMap.entries()).map(
    ([name, revenue]) => ({
      name,
      revenue: Math.round(revenue),
    })
  );

  return NextResponse.json({
    metrics: {
      totalCustomers,
      totalFarmers,
      totalBusinessBuyers,
      totalProducts,
      totalOrders: orders.length,
      totalRevenue,
      pendingVerifications,
      pendingProductsCount,
    },
    revenueByCategory,
    users,
    products,
    orders,
    markets,
    auditLogs,
    settings,
  });
}
