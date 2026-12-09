import { prisma } from "@/lib/prisma";

export async function getAuthorizedFarmContext(farmerId: string) {
  const [
    farmer,
    products,
    orderItems,
    offers,
    harvestPlans,
    expenses,
    logistics,
    marketPrices,
    markets,
  ] = await Promise.all([
    prisma.farmerProfile.findUnique({
      where: { id: farmerId },
      include: { user: { select: { id: true, name: true, preferredLanguage: true } } },
    }),
    prisma.product.findMany({
      where: { farmerId },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.orderItem.findMany({
      where: {
        farmerId,
        order: { fulfillmentStatus: { not: "CANCELLED" } },
      },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            buyerId: true,
            buyerType: true,
            fulfillmentStatus: true,
            paymentStatus: true,
            createdAt: true,
          },
        },
      },
      orderBy: { order: { createdAt: "desc" } },
    }),
    prisma.buyerOffer.findMany({
      where: { farmerId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.harvestPlan.findMany({
      where: { farmerId },
      include: { interests: true },
      orderBy: { expectedDate: "asc" },
    }),
    prisma.farmerExpense.findMany({
      where: { farmerId },
      include: { product: { select: { id: true, name: true } } },
      orderBy: { expenseDate: "desc" },
    }),
    prisma.logisticsBooking.findMany({
      where: { farmerId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.marketPrice.findMany({
      include: { market: true },
      orderBy: { recordedAt: "asc" },
    }),
    prisma.market.findMany({ where: { isActive: true } }),
  ]);

  return {
    farmer,
    products,
    orderItems,
    offers,
    harvestPlans,
    expenses,
    logistics,
    marketPrices,
    markets,
  };
}

export type FarmContextData = Awaited<ReturnType<typeof getAuthorizedFarmContext>>;
