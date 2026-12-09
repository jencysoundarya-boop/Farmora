import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive("Quantity must be at least 1"),
      })
    )
    .min(1, "Cart cannot be empty"),
  addressId: z.string().optional(),
  newAddress: z
    .object({
      label: z.string().default("Home"),
      fullName: z.string().min(2),
      phone: z.string().min(8),
      line1: z.string().min(3),
      city: z.string().min(2),
      district: z.string().min(2),
      pincode: z.string().min(5),
    })
    .optional(),
  deliverySlot: z.string().default("Morning (6 AM - 9 AM)"),
  paymentMethod: z.enum(["UPI", "CARD", "COD"]).default("UPI"),
  notes: z.string().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (user.role === "ADMIN") {
      const orders = await prisma.order.findMany({
        include: {
          buyer: { select: { id: true, name: true, email: true, role: true } },
          address: true,
          items: { include: { farmer: { select: { farmName: true } } } },
          payment: true,
          delivery: true,
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ orders });
    }

    if (user.role === "FARMER" && user.farmerProfile) {
      const orders = await prisma.order.findMany({
        where: {
          items: {
            some: { farmerId: user.farmerProfile.id },
          },
        },
        include: {
          buyer: { select: { id: true, name: true, role: true } },
          address: true,
          items: {
            where: { farmerId: user.farmerProfile.id },
          },
          payment: true,
          delivery: true,
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ orders });
    }

    const orders = await prisma.order.findMany({
      where: { buyerId: user.id },
      include: {
        address: true,
        items: {
          include: {
            farmer: { select: { id: true, farmName: true, district: true } },
          },
        },
        payment: true,
        delivery: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Orders fetch error:", error);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to complete your order." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order request" },
        { status: 400 }
      );
    }

    const { items, addressId, newAddress, deliverySlot, paymentMethod, notes } =
      parsed.data;

    // Transaction-safe stock verification, server-side pricing & atomic decrement
    const createdOrder = await prisma.$transaction(async (tx) => {
      let resolvedAddressId = addressId || null;
      if (!resolvedAddressId && newAddress) {
        const savedAddr = await tx.address.create({
          data: {
            userId: user.id,
            label: newAddress.label,
            fullName: newAddress.fullName,
            phone: newAddress.phone,
            line1: newAddress.line1,
            city: newAddress.city,
            district: newAddress.district,
            pincode: newAddress.pincode,
            isDefault: false,
          },
        });
        resolvedAddressId = savedAddr.id;
      }

      const productIds = items.map((i) => i.productId);
      const dbProducts = await tx.product.findMany({
        where: { id: { in: productIds } },
        include: { farmer: true },
      });

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));
      let subtotal = 0;

      const orderItemsData: Array<{
        productId: string;
        farmerId: string;
        productNameSnapshot: string;
        unitSnapshot: string;
        unitPriceSnapshot: number;
        quantity: number;
        lineTotal: number;
        farmerUserId: string;
      }> = [];

      for (const reqItem of items) {
        const product = productMap.get(reqItem.productId);
        if (!product || product.status !== "ACTIVE") {
          throw new Error(`Product is unavailable or no longer active.`);
        }
        if (product.farmer.verificationStatus !== "APPROVED") {
          throw new Error(`Farmer for ${product.name} is not verified.`);
        }
        if (reqItem.quantity > product.stockQty) {
          throw new Error(
            `Insufficient stock for ${product.name}. Only ${product.stockQty} available.`
          );
        }

        // Atomic decrement with stock guard
        const updated = await tx.product.updateMany({
          where: {
            id: product.id,
            stockQty: { gte: reqItem.quantity },
          },
          data: {
            stockQty: { decrement: reqItem.quantity },
          },
        });

        if (updated.count === 0) {
          throw new Error(`Stock changed for ${product.name}. Please retry.`);
        }

        // Apply bulk price if Business Buyer meets bulkMinQty
        const isBulkEligible =
          user.role === "BUSINESS_BUYER" &&
          product.bulkPrice &&
          reqItem.quantity >= product.bulkMinQty;

        const unitPrice = isBulkEligible ? product.bulkPrice! : product.price;
        const lineTotal = Number((unitPrice * reqItem.quantity).toFixed(2));
        subtotal += lineTotal;

        orderItemsData.push({
          productId: product.id,
          farmerId: product.farmerId,
          productNameSnapshot: product.name,
          unitSnapshot: product.unit,
          unitPriceSnapshot: unitPrice,
          quantity: reqItem.quantity,
          lineTotal,
          farmerUserId: product.farmer.userId,
        });
      }

      const freeThreshold = user.role === "BUSINESS_BUYER" ? 1500 : 499;
      const deliveryFee = subtotal >= freeThreshold ? 0 : 25;
      const total = Number((subtotal + deliveryFee).toFixed(2));
      const orderNumber = `FRM-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}-${Date.now().toString().slice(-3)}`;

      const isInstantPaid = paymentMethod === "UPI" || paymentMethod === "CARD";

      const order = await tx.order.create({
        data: {
          orderNumber,
          buyerId: user.id,
          buyerType: user.role === "BUSINESS_BUYER" ? "BUSINESS_BUYER" : "CUSTOMER",
          addressId: resolvedAddressId,
          deliverySlot,
          subtotal,
          deliveryFee,
          discount: 0,
          total,
          paymentMethod,
          paymentStatus: isInstantPaid ? "PAID" : "PENDING",
          fulfillmentStatus: "PLACED",
          notes: notes || null,
          items: {
            create: orderItemsData.map((item) => ({
              productId: item.productId,
              farmerId: item.farmerId,
              productNameSnapshot: item.productNameSnapshot,
              unitSnapshot: item.unitSnapshot,
              unitPriceSnapshot: item.unitPriceSnapshot,
              quantity: item.quantity,
              lineTotal: item.lineTotal,
            })),
          },
          payment: {
            create: {
              provider:
                paymentMethod === "COD" ? "CASH_ON_DELIVERY" : "FARMORA_PAY_SANDBOX",
              transactionRef: `TXN-${Date.now().toString(36).toUpperCase()}`,
              amount: total,
              status: isInstantPaid ? "PAID" : "PENDING",
              paidAt: isInstantPaid ? new Date() : null,
            },
          },
          delivery: {
            create: {
              deliveryType:
                user.role === "BUSINESS_BUYER"
                  ? "BULK_COLD_CHAIN"
                  : "FARMORA_EXPRESS",
              scheduledDate: deliverySlot,
              trackingNotes: "Order placed and awaiting farmer confirmation",
            },
          },
        },
        include: {
          items: true,
          payment: true,
          delivery: true,
        },
      });

      // Notify buyer and unique farmers
      const uniqueFarmerUserIds = Array.from(
        new Set(orderItemsData.map((i) => i.farmerUserId))
      );

      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Order Confirmed",
          message: `Order ${order.orderNumber} (₹${total}) has been placed successfully.`,
          type: "ORDER",
          link: `/orders/${order.id}`,
        },
      });

      for (const fUserId of uniqueFarmerUserIds) {
        await tx.notification.create({
          data: {
            userId: fUserId,
            title: "New Farm Order Received",
            message: `Order ${order.orderNumber} needs your confirmation.`,
            type: "ORDER",
            link: "/farmer/orders",
          },
        });
      }

      return order;
    });

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to place order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
