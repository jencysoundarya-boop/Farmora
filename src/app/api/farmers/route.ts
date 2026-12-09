import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const district = searchParams.get("district");

    const where: Record<string, unknown> = {
      verificationStatus: "APPROVED",
      user: { status: "ACTIVE" },
    };

    if (district && district !== "all") {
      where.district = district;
    }

    const farmers = await prisma.farmerProfile.findMany({
      where,
      include: {
        user: { select: { name: true, avatarUrl: true } },
        _count: {
          select: {
            products: { where: { status: "ACTIVE" } },
          },
        },
      },
      orderBy: { rating: "desc" },
    });

    return NextResponse.json({ farmers });
  } catch (error) {
    console.error("Farmers fetch error:", error);
    return NextResponse.json({ error: "Failed to load farmers" }, { status: 500 });
  }
}
