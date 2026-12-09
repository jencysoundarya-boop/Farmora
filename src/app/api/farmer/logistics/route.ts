import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const VEHICLE_CATALOG = [
  {
    type: "TWO_WHEELER",
    label: "Two-Wheeler / Small Parcel",
    maxKg: 35,
    ratePerKm: 8,
    baseFare: 60,
    available: true,
  },
  {
    type: "THREE_WHEELER",
    label: "Three-Wheeler Auto",
    maxKg: 300,
    ratePerKm: 14,
    baseFare: 150,
    available: true,
  },
  {
    type: "MINI_GOODS",
    label: "Mini Goods Vehicle (Ace)",
    maxKg: 900,
    ratePerKm: 18,
    baseFare: 280,
    available: true,
  },
  {
    type: "LARGE_GOODS",
    label: "Large Goods Truck",
    maxKg: 3000,
    ratePerKm: 28,
    baseFare: 600,
    available: true,
  },
  {
    type: "REFRIGERATED",
    label: "Refrigerated Cold-Chain Van",
    maxKg: 1500,
    ratePerKm: 36,
    baseFare: 900,
    available: false, // Unavailable in current region — cannot be booked!
  },
];

export async function GET() {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user?.farmerProfile) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.status }
    );
  }

  const bookings = await prisma.logisticsBooking.findMany({
    where: { farmerId: auth.user.farmerProfile.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    bookings,
    vehicles: VEHICLE_CATALOG,
    externalProviderConnected: false,
  });
}

const createBookingSchema = z.object({
  orderId: z.string().optional().nullable(),
  pickupLocation: z.string().min(3),
  deliveryLocation: z.string().min(3),
  productSummary: z.string().min(2),
  quantity: z.coerce.number().int().positive(),
  weightKg: z.coerce.number().positive(),
  packagingType: z.string().default("Ventilated Crates"),
  pickupDate: z.string().min(4),
  preferredTime: z.string().default("Morning (5 AM - 8 AM)"),
  vehicleType: z.enum([
    "TWO_WHEELER",
    "THREE_WHEELER",
    "MINI_GOODS",
    "LARGE_GOODS",
    "REFRIGERATED",
  ]),
  estimatedDistanceKm: z.coerce.number().positive().default(20),
  specialInstructions: z.string().optional(),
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
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid booking data" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const vehicle = VEHICLE_CATALOG.find((v) => v.type === d.vehicleType);
  if (!vehicle || !vehicle.available) {
    return NextResponse.json(
      { error: "Selected vehicle type is currently unavailable for booking." },
      { status: 400 }
    );
  }
  if (d.weightKg > vehicle.maxKg) {
    return NextResponse.json(
      {
        error: `Weight (${d.weightKg} kg) exceeds ${vehicle.label} limit (${vehicle.maxKg} kg).`,
      },
      { status: 400 }
    );
  }

  // Prevent duplicate active booking for same orderId
  if (d.orderId) {
    const existing = await prisma.logisticsBooking.findFirst({
      where: {
        orderId: d.orderId,
        farmerId: auth.user.farmerProfile.id,
        status: { not: "CANCELLED" },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: `An active booking (${existing.bookingNumber}) already exists for this order.` },
        { status: 409 }
      );
    }
  }

  const estimatedCost = Math.round(
    vehicle.baseFare + d.estimatedDistanceKm * vehicle.ratePerKm
  );
  const bookingNumber = `LOG-${new Date().getFullYear()}-${Math.floor(
    100 + Math.random() * 900
  )}-${Date.now().toString().slice(-3)}`;

  const booking = await prisma.logisticsBooking.create({
    data: {
      bookingNumber,
      farmerId: auth.user.farmerProfile.id,
      orderId: d.orderId || null,
      pickupLocation: d.pickupLocation.trim(),
      deliveryLocation: d.deliveryLocation.trim(),
      productSummary: d.productSummary.trim(),
      quantity: d.quantity,
      weightKg: d.weightKg,
      packagingType: d.packagingType,
      pickupDate: new Date(d.pickupDate),
      preferredTime: d.preferredTime,
      vehicleType: d.vehicleType,
      estimatedDistanceKm: d.estimatedDistanceKm,
      estimatedCost,
      providerName: "FARMORA Local Fleet (Estimated)",
      specialInstructions: d.specialInstructions?.trim() || null,
      status: "BOOKING_REQUESTED",
    },
  });

  return NextResponse.json({ booking }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user?.farmerProfile) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.status }
    );
  }

  const { id, status, pickupDate, receiverName, deliveryNotes } =
    await req.json();
  if (!id) {
    return NextResponse.json({ error: "Booking id required" }, { status: 400 });
  }

  const existing = await prisma.logisticsBooking.findUnique({ where: { id } });
  if (!existing || existing.farmerId !== auth.user.farmerProfile.id) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const updated = await prisma.logisticsBooking.update({
    where: { id },
    data: {
      ...(status ? { status } : {}),
      ...(pickupDate ? { pickupDate: new Date(pickupDate) } : {}),
      ...(receiverName ? { receiverName } : {}),
      ...(deliveryNotes ? { deliveryNotes } : {}),
      ...(status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
    },
  });

  return NextResponse.json({ booking: updated });
}
