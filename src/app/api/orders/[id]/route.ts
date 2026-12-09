import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const VALID_STATUSES = [
  "PLACED",
  "ACCEPTED",
  "PROCESSING",
  "READY_FOR_DISPATCH",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      buyer: { select: { id: true, name: true, email: true, phone: true, role: true } },
      address: true,
      items: {
        include: {
          farmer: { select: { id: true, farmName: true, district: true, location: true } },
        },
      },
      payment: true,
      delivery: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const isBuyer = order.buyerId === user.id;
  const isAdmin = user.role === "ADMIN";
  const isFarmerInOrder =
    user.role === "FARMER" &&
    order.items.some((item) => item.farmerId === user.farmerProfile?.id);

  if (!isBuyer && !isAdmin && !isFarmerInOrder) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ order });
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
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const isAdmin = user.role === "ADMIN";
  const isFarmerInOrder =
    user.role === "FARMER" &&
    order.items.some((item) => item.farmerId === user.farmerProfile?.id);
  const isBuyer = order.buyerId === user.id;

  const body = await req.json();
  const nextStatus = body.fulfillmentStatus as string;

  if (!VALID_STATUSES.includes(nextStatus)) {
    return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
  }

  if (isBuyer && !isAdmin && !isFarmerInOrder) {
    if (nextStatus !== "CANCELLED" || order.fulfillmentStatus !== "PLACED") {
      return NextResponse.json(
        { error: "Buyers can only cancel orders before they are accepted." },
        { status: 403 }
      );
    }
  } else if (!isAdmin && !isFarmerInOrder) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.order.update({
    where: { id },
    data: {
      fulfillmentStatus: nextStatus,
      ...(nextStatus === "DELIVERED" ? { paymentStatus: "PAID" } : {}),
    },
    include: { payment: true, delivery: true },
  });

  if (nextStatus === "OUT_FOR_DELIVERY" || nextStatus === "DELIVERED") {
    await prisma.delivery.updateMany({
      where: { orderId: id },
      data: {
        ...(nextStatus === "OUT_FOR_DELIVERY"
          ? { dispatchedAt: new Date(), trackingNotes: "Out for delivery to buyer" }
          : { deliveredAt: new Date(), trackingNotes: "Delivered successfully" }),
      },
    });
  }

  await prisma.notification.create({
    data: {
      userId: order.buyerId,
      title: `Order ${order.orderNumber} Updated`,
      message: `Your order status is now ${nextStatus.replaceAll("_", " ")}.`,
      type: "ORDER",
      link: `/orders/${order.id}`,
    },
  });

  if (isAdmin) {
    await logAudit({
      actorId: user.id,
      action: `ORDER_STATUS_${nextStatus}`,
      entityType: "ORDER",
      entityId: id,
    });
  }

  return NextResponse.json({ order: updated });
}
