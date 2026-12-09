import type { FarmContextData } from "./context";

export interface DailyActionItem {
  id: string;
  priority: "Critical" | "High" | "Medium" | "Low";
  category: "Review" | "Sell" | "Harvest" | "Price" | "Finance";
  title: string;
  reason: string;
  expectedImpact: string;
  module: string;
  actionLabel: string;
  href: string;
}

export function generateDailyFarmActionPlan(
  ctx: FarmContextData
): DailyActionItem[] {
  const actions: DailyActionItem[] = [];

  // 1. New Orders needing confirmation
  const newOrders = ctx.orderItems.filter(
    (i) => i.order.fulfillmentStatus === "PLACED"
  );
  const uniqueNewOrderIds = new Set(newOrders.map((i) => i.orderId));
  if (uniqueNewOrderIds.size > 0) {
    actions.push({
      id: "act-new-orders",
      priority: "Critical",
      category: "Review",
      title: `Confirm ${uniqueNewOrderIds.size} incoming order(s)`,
      reason: "New retail or Pazhamudhir orders are waiting for farm acceptance.",
      expectedImpact: "Prevents delivery SLA delays and unlocks order payout.",
      module: "Orders & Fulfillment",
      actionLabel: "Review Orders",
      href: "/farmer/orders",
    });
  }

  // 2. Pending Buyer Offers
  const pendingOffers = ctx.offers.filter((o) =>
    ["NEW", "COUNTERED_BY_BUYER"].includes(o.status)
  );
  if (pendingOffers.length > 0) {
    const totalVal = pendingOffers.reduce((s, o) => s + o.totalValue, 0);
    actions.push({
      id: "act-offers",
      priority: "High",
      category: "Review",
      title: `${pendingOffers.length} buyer offer(s) awaiting response`,
      reason: `Worth ₹${totalVal.toLocaleString("en-IN")} in potential bulk sales before expiry.`,
      expectedImpact: "Accept or counter-offer to lock in guaranteed B2B volume.",
      module: "Buyer Offers",
      actionLabel: "Respond to Offers",
      href: "/farmer/offers",
    });
  }

  // 3. Approaching Harvests (within 7 days)
  const now = new Date();
  const in7Days = new Date(now);
  in7Days.setDate(now.getDate() + 7);
  const upcomingSoon = ctx.harvestPlans.filter(
    (hp) =>
      !["HARVESTED", "CANCELLED"].includes(hp.status) &&
      new Date(hp.expectedDate) <= in7Days
  );
  if (upcomingSoon.length > 0) {
    const first = upcomingSoon[0];
    actions.push({
      id: "act-harvest",
      priority: "High",
      category: "Harvest",
      title: `Prepare harvest: ${first.productName} (${first.expectedQty} ${first.unit})`,
      reason: `Scheduled for ${new Date(first.expectedDate).toLocaleDateString(
        "en-IN",
        { day: "numeric", month: "short" }
      )} with ${first.interests.length} buyer pre-order interest(s).`,
      expectedImpact: "Ensures timely crate packing and pickup booking.",
      module: "Harvest Planner",
      actionLabel: "Open Harvest Calendar",
      href: "/farmer/harvest-planner",
    });
  }

  // 4. Low Stock / Available Uncommitted Produce
  const lowStock = ctx.products.filter(
    (p) => p.stockQty <= p.lowStockThreshold && p.status === "ACTIVE"
  );
  if (lowStock.length > 0) {
    actions.push({
      id: "act-low-stock",
      priority: "Medium",
      category: "Sell",
      title: `Restock ${lowStock.length} low-inventory product(s)`,
      reason: `${lowStock.map((p) => p.name).slice(0, 2).join(", ")} below threshold.`,
      expectedImpact: "Avoids missed orders on high-visibility listings.",
      module: "My Products",
      actionLabel: "Update Inventory",
      href: "/farmer/products",
    });
  }

  // 5. Below-Market Pricing Check
  const latestMarketAvg = new Map<string, number>();
  for (const mp of ctx.marketPrices) {
    latestMarketAvg.set(mp.productName, mp.avgPrice);
  }
  const underpriced = ctx.products.filter((p) => {
    const mAvg = latestMarketAvg.get(p.name);
    return mAvg !== undefined && p.price < mAvg * 0.92;
  });
  if (underpriced.length > 0) {
    const p = underpriced[0];
    actions.push({
      id: "act-pricing",
      priority: "Medium",
      category: "Price",
      title: `Review price for ${p.name} (₹${p.price}/${p.unit})`,
      reason: `Listed below regional market reference average (₹${latestMarketAvg.get(
        p.name
      )}/${p.unit}).`,
      expectedImpact: "Potential margin improvement without losing competitiveness.",
      module: "Market Intelligence",
      actionLabel: "Evaluate Price",
      href: "/farmer/market-intelligence",
    });
  }

  // 6. Logistics / Finance check
  if (ctx.expenses.length > 0) {
    const totalExp = ctx.expenses.reduce((s, e) => s + e.amount, 0);
    actions.push({
      id: "act-finance",
      priority: "Low",
      category: "Finance",
      title: "Review recorded farm expenses & net margin",
      reason: `₹${totalExp.toLocaleString("en-IN")} in expenses logged across ${ctx.expenses.length} entries.`,
      expectedImpact: "Tracks real net profit after transport and input costs.",
      module: "Profit Analytics",
      actionLabel: "View Profit Report",
      href: "/farmer/profit",
    });
  }

  return actions;
}
