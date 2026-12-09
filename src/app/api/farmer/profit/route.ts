import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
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
  const rangeDays = Number(searchParams.get("days") || "365");
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - rangeDays);

  const [orderItems, expenses, products] = await Promise.all([
    prisma.orderItem.findMany({
      where: {
        farmerId,
        order: {
          fulfillmentStatus: { not: "CANCELLED" },
          createdAt: { gte: cutoff },
        },
      },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            paymentStatus: true,
            fulfillmentStatus: true,
            createdAt: true,
          },
        },
      },
      orderBy: { order: { createdAt: "desc" } },
    }),
    prisma.farmerExpense.findMany({
      where: {
        farmerId,
        expenseDate: { gte: cutoff },
      },
      include: { product: { select: { id: true, name: true } } },
      orderBy: { expenseDate: "desc" },
    }),
    prisma.product.findMany({
      where: { farmerId },
      select: { id: true, name: true, unit: true },
    }),
  ]);

  const totalSales = orderItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalSales - totalExpenses;
  const profitMargin =
    totalSales > 0 ? Number(((netProfit / totalSales) * 100).toFixed(1)) : 0;

  const receivedPayments = orderItems
    .filter(
      (i) =>
        i.order.paymentStatus === "PAID" &&
        i.order.fulfillmentStatus === "DELIVERED"
    )
    .reduce((sum, i) => sum + i.lineTotal, 0);

  const pendingPayments = totalSales - receivedPayments;

  // Expense breakdown by category
  const catMap = new Map<string, number>();
  for (const exp of expenses) {
    catMap.set(exp.category, (catMap.get(exp.category) || 0) + exp.amount);
  }
  const expenseByCategory = Array.from(catMap.entries()).map(
    ([category, amount]) => ({
      category,
      amount: Math.round(amount),
    })
  );

  // Product-wise profit allocation (direct expenses + proportional shared expenses, never double-counted)
  const sharedExpensesTotal = expenses
    .filter((e) => !e.productId)
    .reduce((sum, e) => sum + e.amount, 0);

  const revenueByProd = new Map<string, { name: string; revenue: number }>();
  for (const item of orderItems) {
    const cur = revenueByProd.get(item.productId) || {
      name: item.productNameSnapshot,
      revenue: 0,
    };
    cur.revenue += item.lineTotal;
    revenueByProd.set(item.productId, cur);
  }

  const directExpByProd = new Map<string, number>();
  for (const exp of expenses) {
    if (exp.productId) {
      directExpByProd.set(
        exp.productId,
        (directExpByProd.get(exp.productId) || 0) + exp.amount
      );
    }
  }

  const productProfitability = Array.from(revenueByProd.entries()).map(
    ([productId, info]) => {
      const directCost = directExpByProd.get(productId) || 0;
      const revenueShare = totalSales > 0 ? info.revenue / totalSales : 0;
      const allocatedShared = Number(
        (sharedExpensesTotal * revenueShare).toFixed(2)
      );
      const totalAllocatedCost = Number((directCost + allocatedShared).toFixed(2));
      const profit = Number((info.revenue - totalAllocatedCost).toFixed(2));
      const margin =
        info.revenue > 0
          ? Number(((profit / info.revenue) * 100).toFixed(1))
          : 0;

      return {
        productId,
        name: info.name,
        revenue: info.revenue,
        directCost,
        allocatedShared,
        totalAllocatedCost,
        netProfit: profit,
        margin,
      };
    }
  );

  // Order-wise profitability
  const orderMap = new Map<
    string,
    {
      orderNumber: string;
      date: Date;
      revenue: number;
      paymentStatus: string;
      fulfillmentStatus: string;
    }
  >();
  for (const item of orderItems) {
    const cur = orderMap.get(item.orderId) || {
      orderNumber: item.order.orderNumber,
      date: item.order.createdAt,
      revenue: 0,
      paymentStatus: item.order.paymentStatus,
      fulfillmentStatus: item.order.fulfillmentStatus,
    };
    cur.revenue += item.lineTotal;
    orderMap.set(item.orderId, cur);
  }

  const orderProfitability = Array.from(orderMap.values()).map((o) => {
    const costShare =
      totalSales > 0
        ? Number(((o.revenue / totalSales) * totalExpenses).toFixed(2))
        : 0;
    return {
      ...o,
      allocatedCost: costShare,
      netEarnings: Number((o.revenue - costShare).toFixed(2)),
    };
  });

  return NextResponse.json({
    summary: {
      totalSales,
      totalExpenses,
      grossProfit: totalSales,
      netProfit,
      profitMargin,
      receivedPayments,
      pendingPayments,
      hasRecordedCosts: expenses.length > 0,
    },
    expenseByCategory,
    productProfitability,
    orderProfitability,
    expenses,
    products,
  });
}

const createExpenseSchema = z.object({
  category: z.enum([
    "SEEDS",
    "FERTILIZERS",
    "PESTICIDES",
    "LABOUR",
    "IRRIGATION",
    "ELECTRICITY",
    "EQUIPMENT",
    "PACKAGING",
    "TRANSPORTATION",
    "STORAGE",
    "OTHER",
  ]),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  productId: z.string().optional().nullable(),
  expenseDate: z.string().optional(),
  receiptUrl: z.string().optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user?.farmerProfile) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.status }
    );
  }

  const body = await req.json();
  const parsed = createExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid expense data" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const expense = await prisma.farmerExpense.create({
    data: {
      farmerId: auth.user.farmerProfile.id,
      productId: d.productId || null,
      category: d.category,
      amount: d.amount,
      expenseDate: d.expenseDate ? new Date(d.expenseDate) : new Date(),
      receiptUrl: d.receiptUrl?.trim() || null,
      notes: d.notes?.trim() || null,
    },
  });

  return NextResponse.json({ expense }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user?.farmerProfile) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Expense id required" }, { status: 400 });
  }

  const existing = await prisma.farmerExpense.findUnique({ where: { id } });
  if (!existing || existing.farmerId !== auth.user.farmerProfile.id) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }

  await prisma.farmerExpense.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
