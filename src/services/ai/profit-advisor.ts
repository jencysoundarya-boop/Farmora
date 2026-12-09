import type { FarmContextData } from "./context";

export interface ProfitAdvisorSummary {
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
}

export function analyzeFarmProfit(ctx: FarmContextData): ProfitAdvisorSummary {
  const totalRevenue = ctx.orderItems.reduce((s, i) => s + i.lineTotal, 0);
  const totalExpenses = ctx.expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;
  const profitMarginPct =
    totalRevenue > 0
      ? Number(((netProfit / totalRevenue) * 100).toFixed(1))
      : 0;

  const catTotals = new Map<string, number>();
  for (const exp of ctx.expenses) {
    catTotals.set(exp.category, (catTotals.get(exp.category) || 0) + exp.amount);
  }
  const sortedCats = Array.from(catTotals.entries()).sort((a, b) => b[1] - a[1]);
  const topExpenseCategory = sortedCats[0]
    ? { category: sortedCats[0][0], amount: sortedCats[0][1] }
    : null;

  const sharedExpenses = ctx.expenses
    .filter((e) => !e.productId)
    .reduce((s, e) => s + e.amount, 0);

  const directByProd = new Map<string, number>();
  for (const exp of ctx.expenses) {
    if (exp.productId) {
      directByProd.set(
        exp.productId,
        (directByProd.get(exp.productId) || 0) + exp.amount
      );
    }
  }

  const prodStats = new Map<
    string,
    { name: string; revenue: number; qtySold: number }
  >();
  for (const item of ctx.orderItems) {
    const cur = prodStats.get(item.productId) || {
      name: item.productNameSnapshot,
      revenue: 0,
      qtySold: 0,
    };
    cur.revenue += item.lineTotal;
    cur.qtySold += item.quantity;
    prodStats.set(item.productId, cur);
  }

  const productPriceMap = new Map(ctx.products.map((p) => [p.id, p.price]));

  const cropProfitability = Array.from(prodStats.entries()).map(
    ([productId, st]) => {
      const direct = directByProd.get(productId) || 0;
      const share = totalRevenue > 0 ? st.revenue / totalRevenue : 0;
      const allocatedCost = Number((direct + sharedExpenses * share).toFixed(2));
      const net = Number((st.revenue - allocatedCost).toFixed(2));
      const breakEvenPerUnit =
        st.qtySold > 0 ? Number((allocatedCost / st.qtySold).toFixed(2)) : null;
      const currentSellingPrice = productPriceMap.get(productId) ?? null;

      return {
        productName: st.name,
        revenue: st.revenue,
        allocatedCost,
        netProfit: net,
        breakEvenPerUnit,
        currentSellingPrice,
        isLossMaking: net < 0,
      };
    }
  );

  const costSavingTips: string[] = [];
  if (topExpenseCategory) {
    costSavingTips.push(
      `Highest expense category is ${topExpenseCategory.category} (₹${topExpenseCategory.amount}). Review bulk input or shared transport consolidation.`
    );
  }
  const lossCrops = cropProfitability.filter((c) => c.isLossMaking);
  if (lossCrops.length > 0) {
    costSavingTips.push(
      `${lossCrops.map((c) => c.productName).join(", ")} show negative net margin against allocated costs. Consider raising price above break-even.`
    );
  }
  if (ctx.expenses.length === 0) {
    costSavingTips.push(
      "No production expenses recorded yet. Log seed, fertilizer, and transport costs in Profit Analytics for accurate break-even calculations."
    );
  }

  return {
    totalRevenue,
    totalExpenses,
    netProfit,
    profitMarginPct,
    topExpenseCategory,
    cropProfitability,
    costSavingTips,
  };
}
