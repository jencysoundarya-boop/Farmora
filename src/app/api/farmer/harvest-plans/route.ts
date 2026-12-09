import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireRole } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();

  if (user?.role === "FARMER" && user.farmerProfile) {
    const farmerId = user.farmerProfile.id;
    const [plans, logisticsBookings, offers] = await Promise.all([
      prisma.harvestPlan.findMany({
        where: { farmerId },
        include: {
          interests: { orderBy: { createdAt: "desc" } },
          product: { select: { id: true, name: true, stockQty: true } },
        },
        orderBy: { expectedDate: "asc" },
      }),
      prisma.logisticsBooking.findMany({
        where: { farmerId, status: { not: "CANCELLED" } },
        orderBy: { pickupDate: "asc" },
      }),
      prisma.buyerOffer.findMany({
        where: {
          farmerId,
          status: { in: ["NEW", "COUNTERED_BY_FARMER", "COUNTERED_BY_BUYER", "ACCEPTED", "CONVERTED"] },
        },
        orderBy: { requiredDeliveryDate: "asc" },
      }),
    ]);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekEnd = new Date(todayStart);
    weekEnd.setDate(weekEnd.getDate() + 7);
    const nextWeekEnd = new Date(todayStart);
    nextWeekEnd.setDate(nextWeekEnd.getDate() + 14);

    const activePlans = plans.filter(
      (p) => !["HARVESTED", "CANCELLED"].includes(p.status)
    );

    const thisWeek = activePlans.filter((p) => {
      const d = new Date(p.expectedDate);
      return d >= todayStart && d <= weekEnd;
    }).length;

    const nextWeek = activePlans.filter((p) => {
      const d = new Date(p.expectedDate);
      return d > weekEnd && d <= nextWeekEnd;
    }).length;

    const overdue = activePlans.filter(
      (p) => new Date(p.expectedDate) < todayStart
    ).length;

    const readyForListing = plans.filter(
      (p) => p.status === "READY_FOR_HARVEST" || (p.status === "HARVESTED" && !p.transferredToInventory)
    ).length;

    return NextResponse.json({
      plans,
      logisticsBookings,
      offers,
      insights: {
        thisWeek,
        nextWeek,
        overdue,
        readyForListing,
        scheduledPickups: logisticsBookings.length,
      },
    });
  }

  // Business buyers & public see published upcoming harvests
  const plans = await prisma.harvestPlan.findMany({
    where: {
      isPublished: true,
      status: { notIn: ["CANCELLED", "HARVESTED"] },
    },
    include: {
      farmer: {
        select: { id: true, farmName: true, district: true, location: true },
      },
      interests: user ? { where: { buyerId: user.id } } : false,
    },
    orderBy: { expectedDate: "asc" },
  });

  return NextResponse.json({ plans });
}

const createPlanSchema = z.object({
  productName: z.string().min(2),
  cropVariety: z.string().optional(),
  productId: z.string().optional().nullable(),
  expectedDate: z.string().min(4),
  preOrderDeadline: z.string().optional().nullable(),
  expectedQty: z.coerce.number().int().positive(),
  unit: z.string().default("kg"),
  location: z.string().min(2),
  indicativePrice: z.coerce.number().positive(),
  status: z
    .enum([
      "PLANNED",
      "GROWING",
      "APPROACHING_HARVEST",
      "READY_FOR_HARVEST",
      "HARVESTED",
      "DELAYED",
      "CANCELLED",
    ])
    .default("PLANNED"),
  notes: z.string().optional(),
  imageUrl: z.string().optional(),
  isPublished: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // Business Buyer submitting interest / pre-order enquiry (prevent overcommitment)
  if (body.action === "EXPRESS_INTEREST") {
    const { harvestPlanId, requestedQty, message, isPreOrder } = body;
    const qty = Number(requestedQty);
    if (!harvestPlanId || !qty || qty <= 0) {
      return NextResponse.json(
        { error: "Valid harvestPlanId and requestedQty are required" },
        { status: 400 }
      );
    }

    const plan = await prisma.harvestPlan.findUnique({
      where: { id: harvestPlanId },
      include: { farmer: true, interests: true },
    });
    if (!plan || !plan.isPublished) {
      return NextResponse.json(
        { error: "Upcoming harvest not found" },
        { status: 404 }
      );
    }

    const committedQty = plan.interests.reduce(
      (s, i) => s + i.requestedQty,
      0
    );
    const remainingQty = Math.max(0, plan.expectedQty - committedQty);
    if (qty > remainingQty) {
      return NextResponse.json(
        {
          error: `Only ${remainingQty} ${plan.unit} remaining uncommitted for this harvest.`,
        },
        { status: 400 }
      );
    }

    const interest = await prisma.buyerInterest.create({
      data: {
        harvestPlanId,
        buyerId: user.id,
        buyerName: user.businessBuyerProfile?.businessName || user.name,
        requestedQty: qty,
        message: message || null,
        isPreOrder: Boolean(isPreOrder),
      },
    });

    await prisma.notification.create({
      data: {
        userId: plan.farmer.userId,
        title: isPreOrder ? "New Pre-Order Enquiry" : "Buyer Interest Received",
        message: `${interest.buyerName} expressed interest in ${interest.requestedQty} ${plan.unit} of ${plan.productName}.`,
        type: "ORDER",
        link: "/farmer/harvest-planner",
      },
    });

    return NextResponse.json({ interest }, { status: 201 });
  }

  // Farmer creating a Harvest Plan
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user?.farmerProfile) {
    return NextResponse.json(
      { error: auth.error || "Farmer profile required" },
      { status: auth.status }
    );
  }

  const parsed = createPlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid harvest plan" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const targetDate = new Date(d.expectedDate);
  const dayStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  // Prevent duplicate harvest entries on same date for same product
  const duplicate = await prisma.harvestPlan.findFirst({
    where: {
      farmerId: auth.user.farmerProfile.id,
      productName: d.productName.trim(),
      expectedDate: { gte: dayStart, lt: dayEnd },
      status: { not: "CANCELLED" },
    },
  });
  if (duplicate) {
    return NextResponse.json(
      {
        error: `A harvest plan for "${d.productName}" already exists on ${d.expectedDate}.`,
      },
      { status: 409 }
    );
  }

  const plan = await prisma.harvestPlan.create({
    data: {
      farmerId: auth.user.farmerProfile.id,
      productId: d.productId || null,
      productName: d.productName.trim(),
      cropVariety: d.cropVariety?.trim() || null,
      expectedDate: targetDate,
      preOrderDeadline: d.preOrderDeadline
        ? new Date(d.preOrderDeadline)
        : null,
      expectedQty: d.expectedQty,
      unit: d.unit.trim(),
      location: d.location.trim(),
      indicativePrice: d.indicativePrice,
      notes: d.notes?.trim() || null,
      imageUrl: d.imageUrl?.trim() || null,
      isPublished: d.isPublished,
      status: d.status,
    },
  });

  return NextResponse.json({ plan }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user?.farmerProfile) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.status }
    );
  }

  const body = await req.json();
  const { id, transferToProductId, actualHarvestedQty } = body;
  if (!id) {
    return NextResponse.json({ error: "Plan id is required" }, { status: 400 });
  }

  const existing = await prisma.harvestPlan.findUnique({ where: { id } });
  if (!existing || existing.farmerId !== auth.user.farmerProfile.id) {
    return NextResponse.json({ error: "Harvest plan not found" }, { status: 404 });
  }

  // Confirm actual harvested quantity & transfer to available inventory (never auto-adding estimated qty)
  if (transferToProductId) {
    if (existing.transferredToInventory) {
      return NextResponse.json(
        { error: "This harvest has already been transferred to inventory." },
        { status: 400 }
      );
    }
    const confirmedQty = Number(actualHarvestedQty);
    if (!Number.isFinite(confirmedQty) || confirmedQty <= 0) {
      return NextResponse.json(
        { error: "Please confirm a valid actual harvested quantity (> 0)." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.findUnique({
        where: { id: transferToProductId },
      });
      if (!prod || prod.farmerId !== auth.user!.farmerProfile!.id) {
        throw new Error("Target product not found in your catalog.");
      }
      await tx.product.update({
        where: { id: prod.id },
        data: { stockQty: { increment: confirmedQty } },
      });
      return tx.harvestPlan.update({
        where: { id: existing.id },
        data: {
          status: "HARVESTED",
          actualHarvestedQty: confirmedQty,
          transferredToInventory: true,
        },
      });
    });
    return NextResponse.json({ plan: result });
  }

  // Edit Harvest Plan details or status
  const updated = await prisma.harvestPlan.update({
    where: { id },
    data: {
      ...(typeof body.productName === "string"
        ? { productName: body.productName.trim() }
        : {}),
      ...(body.cropVariety !== undefined
        ? { cropVariety: body.cropVariety?.trim() || null }
        : {}),
      ...(body.expectedDate
        ? { expectedDate: new Date(body.expectedDate) }
        : {}),
      ...(body.preOrderDeadline !== undefined
        ? {
            preOrderDeadline: body.preOrderDeadline
              ? new Date(body.preOrderDeadline)
              : null,
          }
        : {}),
      ...(body.expectedQty ? { expectedQty: Number(body.expectedQty) } : {}),
      ...(body.unit ? { unit: body.unit } : {}),
      ...(body.location ? { location: body.location.trim() } : {}),
      ...(body.indicativePrice
        ? { indicativePrice: Number(body.indicativePrice) }
        : {}),
      ...(body.notes !== undefined ? { notes: body.notes?.trim() || null } : {}),
      ...(typeof body.isPublished === "boolean"
        ? { isPublished: body.isPublished }
        : {}),
      ...(body.status ? { status: body.status } : {}),
    },
  });

  return NextResponse.json({ plan: updated });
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
    return NextResponse.json({ error: "Plan id is required" }, { status: 400 });
  }

  const existing = await prisma.harvestPlan.findUnique({ where: { id } });
  if (!existing || existing.farmerId !== auth.user.farmerProfile.id) {
    return NextResponse.json({ error: "Harvest plan not found" }, { status: 404 });
  }

  await prisma.harvestPlan.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
