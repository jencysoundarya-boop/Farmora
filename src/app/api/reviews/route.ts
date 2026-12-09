import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(3, "Please enter a brief review"),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to leave a review" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid review" },
      { status: 400 }
    );
  }

  const review = await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      userId: user.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment.trim(),
    },
    include: {
      user: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ review }, { status: 201 });
}
