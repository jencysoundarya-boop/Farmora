import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, UserRole } from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(8, "Valid phone number is required").optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["CUSTOMER", "BUSINESS_BUYER", "FARMER"]).default("CUSTOMER"),
  farmName: z.string().optional(),
  farmLocation: z.string().optional(),
  district: z.string().optional(),
  farmingMethod: z.string().optional(),
  businessName: z.string().optional(),
  businessType: z.string().optional(),
  gstNumber: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const normalizedEmail = data.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email: normalizedEmail,
        phone: data.phone?.trim() || null,
        passwordHash,
        role: data.role,
        status: data.role === "FARMER" ? "PENDING" : "ACTIVE",
        ...(data.role === "CUSTOMER"
          ? {
              customerProfile: {
                create: { preferredDistrict: data.district || "Coimbatore" },
              },
            }
          : {}),
        ...(data.role === "BUSINESS_BUYER"
          ? {
              businessBuyerProfile: {
                create: {
                  businessName: data.businessName || `${data.name}'s Pazhamudhir`,
                  businessType: data.businessType || "Pazhamudhir Nilayam",
                  gstNumber: data.gstNumber || null,
                  city: data.district || "Coimbatore",
                },
              },
            }
          : {}),
        ...(data.role === "FARMER"
          ? {
              farmerProfile: {
                create: {
                  farmName: data.farmName || `${data.name} Farms`,
                  location: data.farmLocation || "Local Farm Area",
                  district: data.district || "Coimbatore",
                  farmingMethod: data.farmingMethod || "Sustainable Farming",
                  verificationStatus: "PENDING",
                },
              },
            }
          : {}),
      },
      include: {
        farmerProfile: true,
        businessBuyerProfile: true,
        customerProfile: true,
      },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          farmerProfile: user.farmerProfile,
          businessBuyerProfile: user.businessBuyerProfile,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
