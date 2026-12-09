import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: true, persisted: "guest" });
  }

  const { language } = await req.json();
  if (language !== "en" && language !== "ta") {
    return NextResponse.json({ error: "Unsupported language" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { preferredLanguage: language },
  });

  return NextResponse.json({ ok: true, language, persisted: "user" });
}
