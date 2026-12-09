import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  answerFarmerAssistantQuery,
  getFarmoraIntelligenceOverview,
} from "@/services/ai/farmora-ai";

interface StoredMessage {
  id: string;
  role: "user" | "ai";
  text: string;
  dataSourcesUsed?: string[];
  suggestedActions?: Array<{ label: string; href: string }>;
  createdAt: string;
}

async function getConversationHistory(userId: string): Promise<StoredMessage[]> {
  const row = await prisma.platformSetting.findUnique({
    where: { key: `ai_history_${userId}` },
  });
  if (!row) return [];
  try {
    const parsed = JSON.parse(row.valueJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveConversationHistory(
  userId: string,
  messages: StoredMessage[]
) {
  const trimmed = messages.slice(-20);
  await prisma.platformSetting.upsert({
    where: { key: `ai_history_${userId}` },
    create: {
      key: `ai_history_${userId}`,
      valueJson: JSON.stringify(trimmed),
    },
    update: {
      valueJson: JSON.stringify(trimmed),
    },
  });
}

export async function GET(req: NextRequest) {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user?.farmerProfile) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(req.url);
  const product = searchParams.get("product") || undefined;
  const qtyParam = searchParams.get("qty");
  const qty = qtyParam ? Number(qtyParam) : undefined;

  const [overview, history] = await Promise.all([
    getFarmoraIntelligenceOverview(auth.user.farmerProfile.id, product, qty),
    getConversationHistory(auth.user.id),
  ]);

  return NextResponse.json({
    ...overview,
    history,
  });
}

const askSchema = z.object({
  question: z.string().min(2).max(500),
  lang: z.enum(["en", "ta"]).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user?.farmerProfile) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.status }
    );
  }

  const rl = checkRateLimit(`ai_${auth.user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many AI requests. Please wait a minute." },
      { status: 429 }
    );
  }

  const body = await req.json();

  // Confirmation-gated AI Action: Create Price Alert
  if (body.action === "CREATE_PRICE_ALERT") {
    const targetPrice = Number(body.targetPrice);
    if (!body.productName || !Number.isFinite(targetPrice) || targetPrice <= 0) {
      return NextResponse.json(
        { error: "Valid productName and targetPrice required" },
        { status: 400 }
      );
    }
    const key = `price_alerts_${auth.user.id}`;
    const existing = await prisma.platformSetting.findUnique({ where: { key } });
    const alerts = existing ? JSON.parse(existing.valueJson) : [];
    alerts.unshift({
      id: `pa-${Date.now().toString(36)}`,
      productName: String(body.productName),
      targetPrice,
      enabled: true,
      createdAt: new Date().toISOString(),
    });
    await prisma.platformSetting.upsert({
      where: { key },
      create: { key, valueJson: JSON.stringify(alerts) },
      update: { valueJson: JSON.stringify(alerts) },
    });
    return NextResponse.json({ ok: true, message: "Price alert created." });
  }

  const parsed = askSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please enter a question." },
      { status: 400 }
    );
  }

  const response = await answerFarmerAssistantQuery(
    auth.user.farmerProfile.id,
    parsed.data.question.trim(),
    parsed.data.lang || "en"
  );

  const history = await getConversationHistory(auth.user.id);
  const nowIso = new Date().toISOString();
  const updatedHistory: StoredMessage[] = [
    ...history,
    {
      id: `u-${Date.now()}`,
      role: "user",
      text: parsed.data.question.trim(),
      createdAt: nowIso,
    },
    {
      id: `a-${Date.now() + 1}`,
      role: "ai",
      text: response.answer,
      dataSourcesUsed: response.dataSourcesUsed,
      suggestedActions: response.suggestedActions,
      createdAt: nowIso,
    },
  ];
  await saveConversationHistory(auth.user.id, updatedHistory);

  return NextResponse.json({
    ...response,
    history: updatedHistory.slice(-20),
  });
}

export async function DELETE() {
  const auth = await requireRole(["FARMER"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await saveConversationHistory(auth.user.id, []);
  return NextResponse.json({ ok: true });
}
