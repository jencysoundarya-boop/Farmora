import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      include: {
        category: true,
        farmer: true,
        reviews: {
          include: {
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const marketPrices = await prisma.marketPrice.findMany({
      where: {
        productName: { contains: product.name.split(" ")[0] },
      },
      include: { market: true },
      orderBy: { recordedAt: "desc" },
      take: 14,
    });

    return NextResponse.json({ product, marketPrices });
  } catch (error) {
    console.error("Product detail error:", error);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const isAdmin = user.role === "ADMIN";
  const isOwner = user.role === "FARMER" && user.farmerProfile?.id === existing.farmerId;

  if (!isAdmin && !isOwner) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const updateData: Record<string, unknown> = {};

    if (isOwner) {
      if (typeof body.name === "string") updateData.name = body.name.trim();
      if (typeof body.description === "string") updateData.description = body.description.trim();
      if (typeof body.price === "number" && body.price > 0) updateData.price = body.price;
      if (body.compareAtPrice !== undefined) updateData.compareAtPrice = body.compareAtPrice;
      if (body.bulkPrice !== undefined) updateData.bulkPrice = body.bulkPrice;
      if (typeof body.stockQty === "number" && body.stockQty >= 0) updateData.stockQty = body.stockQty;
      if (typeof body.unit === "string") updateData.unit = body.unit;
      if (typeof body.isOrganic === "boolean") updateData.isOrganic = body.isOrganic;
      if (body.status === "ACTIVE" || body.status === "PAUSED") {
        updateData.status = body.status;
      }
    }

    if (isAdmin) {
      if (["PENDING_APPROVAL", "ACTIVE", "PAUSED", "REJECTED"].includes(body.status)) {
        updateData.status = body.status;
      }
      if (typeof body.isFeatured === "boolean") updateData.isFeatured = body.isFeatured;
    }

    const updated = await prisma.product.update({
      where: { id },
      data: updateData,
      include: { category: true },
    });

    if (isAdmin && body.status) {
      await logAudit({
        actorId: user.id,
        action: `PRODUCT_${body.status}`,
        entityType: "PRODUCT",
        entityId: id,
        details: { productName: updated.name, newStatus: body.status },
      });
    }

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("Update product error:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const isAdmin = user.role === "ADMIN";
  const isOwner = user.role === "FARMER" && user.farmerProfile?.id === existing.farmerId;
  if (!isAdmin && !isOwner) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.product.update({
    where: { id },
    data: { status: "PAUSED" },
  });

  return NextResponse.json({ ok: true });
}
