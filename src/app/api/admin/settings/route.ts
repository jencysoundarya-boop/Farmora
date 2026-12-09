import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const settings = await prisma.platformSetting.findMany();
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { key, value } = await req.json();
  if (!key) {
    return NextResponse.json({ error: "key is required" }, { status: 400 });
  }

  const setting = await prisma.platformSetting.upsert({
    where: { key },
    create: { key, valueJson: JSON.stringify(value) },
    update: { valueJson: JSON.stringify(value) },
  });

  await logAudit({
    actorId: auth.user.id,
    action: "PLATFORM_SETTING_UPDATED",
    entityType: "SETTING",
    entityId: key,
    details: { value },
  });

  return NextResponse.json({ setting });
}
