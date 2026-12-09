import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { userId, status, verificationStatus } = await req.json();
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    if (status && ["ACTIVE", "PENDING", "SUSPENDED"].includes(status)) {
      await prisma.user.update({
        where: { id: userId },
        data: { status },
      });
      await logAudit({
        actorId: auth.user.id,
        action: `USER_STATUS_${status}`,
        entityType: "USER",
        entityId: userId,
      });
    }

    if (
      verificationStatus &&
      ["PENDING", "APPROVED", "REJECTED"].includes(verificationStatus)
    ) {
      await prisma.farmerProfile.updateMany({
        where: { userId },
        data: {
          verificationStatus,
          verifiedAt: verificationStatus === "APPROVED" ? new Date() : null,
        },
      });
      if (verificationStatus === "APPROVED") {
        await prisma.user.update({
          where: { id: userId },
          data: { status: "ACTIVE" },
        });
      }

      await prisma.notification.create({
        data: {
          userId,
          title:
            verificationStatus === "APPROVED"
              ? "Farm Verification Approved"
              : "Farm Verification Update",
          message:
            verificationStatus === "APPROVED"
              ? "Congratulations! Your farm is now verified and you can publish products on FARMORA."
              : `Your farm verification status changed to ${verificationStatus}.`,
          type: "SYSTEM",
          link: "/farmer",
        },
      });

      await logAudit({
        actorId: auth.user.id,
        action: `FARMER_VERIFICATION_${verificationStatus}`,
        entityType: "FARMER",
        entityId: userId,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin user update error:", error);
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
  }
}
