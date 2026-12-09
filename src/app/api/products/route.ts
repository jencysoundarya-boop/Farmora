import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireRole } from "@/lib/auth";
import { slugify } from "@/lib/format";

const createProductSchema = z.object({
  name: z.string().min(2, "Product name is required"),
  categoryId: z.string().min(1, "Category is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  unit: z.string().min(1, "Unit is required"),
  price: z.coerce.number().positive("Price must be greater than 0"),
  compareAtPrice: z.coerce.number().positive().optional().nullable(),
  bulkPrice: z.coerce.number().positive().optional().nullable(),
  bulkMinQty: z.coerce.number().int().min(1).default(10),
  stockQty: z.coerce.number().int().min(0, "Stock cannot be negative"),
  lowStockThreshold: z.coerce.number().int().min(1).default(10),
  images: z.array(z.string()).optional(),
  isOrganic: z.boolean().default(false),
  originLocation: z.string().optional(),
  harvestDate: z.string().optional(),
  status: z.enum(["ACTIVE", "DRAFT"]).default("ACTIVE"),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const district = searchParams.get("district");
    const organic = searchParams.get("organic");
    const trending = searchParams.get("trending");
    const bestSeller = searchParams.get("bestSeller");
    const featured = searchParams.get("featured");
    const farmerId = searchParams.get("farmerId");
    const sort = searchParams.get("sort") || "featured";
    const includeAll = searchParams.get("includeAll") === "true";

    const sessionUser = includeAll ? await getSessionUser() : null;
    const isAdmin = sessionUser?.role === "ADMIN";
    const isFarmerOwner =
      sessionUser?.role === "FARMER" &&
      farmerId &&
      sessionUser.farmerProfile?.id === farmerId;

    const where: Record<string, unknown> = {};
    if (!(includeAll && (isAdmin || isFarmerOwner))) {
      where.status = "ACTIVE";
      where.farmer = { verificationStatus: "APPROVED" };
    }
    if (category && category !== "all") {
      where.category = { slug: category };
    }
    if (district && district !== "all") {
      where.farmer = {
        ...(where.farmer as Record<string, unknown> | undefined),
        district,
      };
    }
    if (farmerId) {
      where.farmerId = farmerId;
    }
    if (organic === "true") where.isOrganic = true;
    if (trending === "true") where.isTrending = true;
    if (bestSeller === "true") where.isBestSeller = true;
    if (featured === "true") where.isFeatured = true;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const orderBy =
      sort === "price_asc"
        ? { price: "asc" as const }
        : sort === "price_desc"
        ? { price: "desc" as const }
        : sort === "newest"
        ? { createdAt: "desc" as const }
        : [{ isFeatured: "desc" as const }, { createdAt: "desc" as const }];

    const products = await prisma.product.findMany({
      where,
      orderBy,
      include: {
        category: true,
        farmer: {
          select: {
            id: true,
            farmName: true,
            district: true,
            location: true,
            farmingMethod: true,
            verificationStatus: true,
            rating: true,
          },
        },
        reviews: {
          select: { rating: true },
        },
      },
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Products fetch error:", error);
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const farmer = auth.user.farmerProfile;
  if (!farmer) {
    return NextResponse.json({ error: "Farmer profile not found" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Business rule BR-01: Only approved farmers can publish ACTIVE products (drafts allowed)
  const requestedStatus = body?.status === "DRAFT" ? "DRAFT" : "ACTIVE";
  if (requestedStatus === "ACTIVE" && farmer.verificationStatus !== "APPROVED") {
    return NextResponse.json(
      {
        error:
          "Your farm account is pending admin verification. Only approved farmers can publish active products (you may save as Draft).",
      },
      { status: 403 }
    );
  }

  try {
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const baseSlug = slugify(data.name);
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;

    const product = await prisma.product.create({
      data: {
        farmerId: farmer.id,
        categoryId: data.categoryId,
        name: data.name.trim(),
        slug: uniqueSlug,
        description: data.description.trim(),
        unit: data.unit.trim(),
        price: data.price,
        compareAtPrice: data.compareAtPrice || null,
        bulkPrice: data.bulkPrice || null,
        bulkMinQty: data.bulkMinQty,
        stockQty: data.stockQty,
        lowStockThreshold: data.lowStockThreshold,
        imagesJson: JSON.stringify(
          data.images && data.images.length > 0
            ? data.images
            : ["/images/produce-placeholder.svg"]
        ),
        isOrganic: data.isOrganic,
        originLocation: data.originLocation || `${farmer.location}, ${farmer.district}`,
        harvestDate: data.harvestDate || "Freshly Harvested",
        status: data.status,
      },
      include: { category: true },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
