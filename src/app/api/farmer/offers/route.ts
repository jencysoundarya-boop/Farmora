import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role === "FARMER" && user.farmerProfile) {
    const offers = await prisma.buyerOffer.findMany({
      where: { farmerId: user.farmerProfile.id },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        product: { select: { id: true, name: true, stockQty: true, price: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ offers });
  }

  const offers = await prisma.buyerOffer.findMany({
    where: { buyerId: user.id },
    include: {
      farmer: { select: { id: true, farmName: true, district: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ offers });
}

const createOfferSchema = z.object({
  farmerId: z.string().min(1),
  productId: z.string().optional().nullable(),
  productName: z.string().min(2),
  unit: z.string().default("kg"),
  requestedQty: z.coerce.number().int().positive(),
  offeredPricePerUnit: z.coerce.number().positive(),
  requiredDeliveryDate: z.string().min(4),
  deliveryLocation: z.string().min(2),
  message: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createOfferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid offer data" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const farmer = await prisma.farmerProfile.findUnique({
    where: { id: d.farmerId },
  });
  if (!farmer) {
    return NextResponse.json({ error: "Farmer not found" }, { status: 404 });
  }

  const buyerName = user.businessBuyerProfile?.businessName || user.name;
  const totalValue = Number((d.requestedQty * d.offeredPricePerUnit).toFixed(2));
  const offerNumber = `OFR-${new Date().getFullYear()}-${Math.floor(
    100 + Math.random() * 900
  )}-${Date.now().toString().slice(-3)}`;

  const offer = await prisma.buyerOffer.create({
    data: {
      offerNumber,
      farmerId: farmer.id,
      buyerId: user.id,
      buyerName,
      productId: d.productId || null,
      productName: d.productName,
      unit: d.unit,
      requestedQty: d.requestedQty,
      offeredPricePerUnit: d.offeredPricePerUnit,
      totalValue,
      requiredDeliveryDate: new Date(d.requiredDeliveryDate),
      deliveryLocation: d.deliveryLocation,
      expiresAt: new Date(Date.now() + 86400000 * 3),
      status: "NEW",
      messages: {
        create: {
          senderId: user.id,
          senderName: buyerName,
          senderRole:
            user.role === "FARMER" ? "FARMER" : "BUSINESS_BUYER",
          message:
            d.message?.trim() ||
            `Requested ${d.requestedQty} ${d.unit} at ₹${d.offeredPricePerUnit}/${d.unit}.`,
          proposedPrice: d.offeredPricePerUnit,
          proposedQty: d.requestedQty,
          proposedDeliveryDate: new Date(d.requiredDeliveryDate),
        },
      },
    },
    include: { messages: true },
  });

  await prisma.notification.create({
    data: {
      userId: farmer.userId,
      title: "New Buyer Offer Received",
      message: `${buyerName} offered ₹${d.offeredPricePerUnit}/${d.unit} for ${d.requestedQty} ${d.unit} of ${d.productName}.`,
      type: "ORDER",
      link: "/farmer/offers",
    },
  });

  return NextResponse.json({ offer }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const {
    offerId,
    action,
    proposedPrice,
    proposedQty,
    proposedDeliveryDate,
    message,
  } = await req.json();

  if (!offerId || !action) {
    return NextResponse.json(
      { error: "offerId and action are required" },
      { status: 400 }
    );
  }

  const offer = await prisma.buyerOffer.findUnique({
    where: { id: offerId },
    include: { farmer: true, product: true },
  });

  if (!offer) {
    return NextResponse.json({ error: "Offer not found" }, { status: 404 });
  }

  const isFarmer =
    user.role === "FARMER" && user.farmerProfile?.id === offer.farmerId;
  const isBuyer = offer.buyerId === user.id;

  if (!isFarmer && !isBuyer) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const senderName = isFarmer
    ? offer.farmer.farmName
    : user.businessBuyerProfile?.businessName || user.name;
  const senderRole = isFarmer ? "FARMER" : "BUSINESS_BUYER";

  if (action === "REJECT") {
    const updated = await prisma.buyerOffer.update({
      where: { id: offerId },
      data: {
        status: "REJECTED",
        messages: {
          create: {
            senderId: user.id,
            senderName,
            senderRole,
            message: message || "Offer declined.",
          },
        },
      },
    });
    return NextResponse.json({ offer: updated });
  }

  if (action === "COUNTER" || action === "REQUEST_INFO") {
    const nextPrice =
      proposedPrice && Number(proposedPrice) > 0
        ? Number(proposedPrice)
        : offer.offeredPricePerUnit;
    const nextQty =
      proposedQty && Number(proposedQty) > 0
        ? Number(proposedQty)
        : offer.requestedQty;
    const nextStatus =
      action === "REQUEST_INFO"
        ? offer.status
        : isFarmer
        ? "COUNTERED_BY_FARMER"
        : "COUNTERED_BY_BUYER";

    const updated = await prisma.buyerOffer.update({
      where: { id: offerId },
      data: {
        offeredPricePerUnit: nextPrice,
        requestedQty: nextQty,
        totalValue: Number((nextPrice * nextQty).toFixed(2)),
        ...(proposedDeliveryDate
          ? { requiredDeliveryDate: new Date(proposedDeliveryDate) }
          : {}),
        status: nextStatus,
        messages: {
          create: {
            senderId: user.id,
            senderName,
            senderRole,
            message:
              message ||
              `Counter offer: ${nextQty} ${offer.unit} at ₹${nextPrice}/${offer.unit}.`,
            proposedPrice: nextPrice,
            proposedQty: nextQty,
            ...(proposedDeliveryDate
              ? { proposedDeliveryDate: new Date(proposedDeliveryDate) }
              : {}),
          },
        },
      },
      include: { messages: true },
    });

    const recipientUserId = isFarmer ? offer.buyerId : offer.farmer.userId;
    await prisma.notification.create({
      data: {
        userId: recipientUserId,
        title: `Offer ${offer.offerNumber} Updated`,
        message: `${senderName} sent a ${
          action === "REQUEST_INFO" ? "message" : "counter-offer"
        }: ₹${nextPrice}/${offer.unit} × ${nextQty}.`,
        type: "ORDER",
        link: isFarmer ? "/business" : "/farmer/offers",
      },
    });

    return NextResponse.json({ offer: updated });
  }

  if (action === "ACCEPT") {
    // Transaction-safe Offer -> Order conversion + stock revalidation
    try {
      const result = await prisma.$transaction(async (tx) => {
        if (offer.status === "CONVERTED" || offer.convertedOrderId) {
          throw new Error("Offer has already been converted to an order.");
        }

        let targetProductId = offer.productId;
        if (targetProductId) {
          const prod = await tx.product.findUnique({
            where: { id: targetProductId },
          });
          if (!prod || prod.stockQty < offer.requestedQty) {
            throw new Error(
              `Insufficient stock to fulfill ${offer.requestedQty} ${offer.unit}.`
            );
          }
          const dec = await tx.product.updateMany({
            where: {
              id: targetProductId,
              stockQty: { gte: offer.requestedQty },
            },
            data: { stockQty: { decrement: offer.requestedQty } },
          });
          if (dec.count === 0) {
            throw new Error("Stock changed concurrently. Please retry.");
          }
        } else {
          // Fallback to first active product of farmer if offer was custom-named
          const fallbackProd = await tx.product.findFirst({
            where: { farmerId: offer.farmerId },
          });
          if (!fallbackProd) {
            throw new Error("No linked product found for order conversion.");
          }
          targetProductId = fallbackProd.id;
        }

        const orderNumber = `FRM-${new Date().getFullYear()}-${Math.floor(
          1000 + Math.random() * 9000
        )}-${Date.now().toString().slice(-3)}`;

        const order = await tx.order.create({
          data: {
            orderNumber,
            buyerId: offer.buyerId,
            buyerType: "BUSINESS_BUYER",
            deliverySlot: `Scheduled (${new Date(
              offer.requiredDeliveryDate
            ).toLocaleDateString("en-IN")})`,
            subtotal: offer.totalValue,
            deliveryFee: 0,
            discount: 0,
            total: offer.totalValue,
            paymentMethod: "UPI",
            paymentStatus: "PENDING",
            fulfillmentStatus: "ACCEPTED",
            notes: `Converted from negotiated offer ${offer.offerNumber} (${offer.deliveryLocation})`,
            items: {
              create: [
                {
                  productId: targetProductId,
                  farmerId: offer.farmerId,
                  productNameSnapshot: offer.productName,
                  unitSnapshot: offer.unit,
                  unitPriceSnapshot: offer.offeredPricePerUnit,
                  quantity: offer.requestedQty,
                  lineTotal: offer.totalValue,
                },
              ],
            },
            payment: {
              create: {
                provider: "FARMORA_B2B_NEGOTIATED",
                transactionRef: `TXN-OFR-${Date.now().toString(36).toUpperCase()}`,
                amount: offer.totalValue,
                status: "PENDING",
              },
            },
            delivery: {
              create: {
                deliveryType: "BULK_NEGOTIATED",
                scheduledDate: new Date(
                  offer.requiredDeliveryDate
                ).toLocaleDateString("en-IN"),
                trackingNotes: `Negotiated B2B order to ${offer.deliveryLocation}`,
              },
            },
          },
        });

        const updatedOffer = await tx.buyerOffer.update({
          where: { id: offerId },
          data: {
            status: "CONVERTED",
            convertedOrderId: order.id,
            messages: {
              create: {
                senderId: user.id,
                senderName,
                senderRole,
                message: `Offer accepted and converted to Order ${order.orderNumber}.`,
                proposedPrice: offer.offeredPricePerUnit,
                proposedQty: offer.requestedQty,
              },
            },
          },
          include: { messages: true },
        });

        await tx.notification.createMany({
          data: [
            {
              userId: offer.farmer.userId,
              title: "Offer Converted to Order",
              message: `Offer ${offer.offerNumber} is now Order ${order.orderNumber} (₹${offer.totalValue}).`,
              type: "ORDER",
              link: "/farmer/orders",
            },
            {
              userId: offer.buyerId,
              title: "Negotiated Offer Accepted",
              message: `Your offer ${offer.offerNumber} was accepted as Order ${order.orderNumber}.`,
              type: "ORDER",
              link: `/orders/${order.id}`,
            },
          ],
        });

        return { offer: updatedOffer, order };
      });

      return NextResponse.json(result);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to accept offer";
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
