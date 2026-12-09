import { getAuthorizedFarmContext } from "./context";
import { computeSmartSellingAdvice } from "./selling-advisor";
import { analyzeBuyerOffers } from "./buyer-matching";
import { analyzeFarmProfit } from "./profit-advisor";
import { generateDailyFarmActionPlan } from "./action-plan";
import type { AIConversationResponse } from "@/types/farmora";

export async function getFarmoraIntelligenceOverview(
  farmerId: string,
  productFilter?: string,
  qtyOverride?: number
) {
  const ctx = await getAuthorizedFarmContext(farmerId);
  const dailyActionPlan = generateDailyFarmActionPlan(ctx);
  const sellingAdvice = computeSmartSellingAdvice(
    ctx,
    productFilter,
    qtyOverride
  );
  const buyerMatches = analyzeBuyerOffers(ctx);
  const profitSummary = analyzeFarmProfit(ctx);

  const upcomingHarvests = ctx.harvestPlans
    .filter((h) => !["HARVESTED", "CANCELLED"].includes(h.status))
    .slice(0, 4);

  return {
    farmerName: ctx.farmer?.user.name || "Farmer",
    farmName: ctx.farmer?.farmName || "Your Farm",
    district: ctx.farmer?.district || "",
    dailyActionPlan,
    sellingAdvice,
    buyerMatches,
    profitSummary,
    upcomingHarvests,
    inventoryCount: ctx.products.length,
    totalStockUnits: ctx.products.reduce((s, p) => s + p.stockQty, 0),
  };
}

/**
 * Bilingual (English & Tamil) Conversational Intelligence.
 * Strictly grounded in authorized farmer records; never fabricates prices or dosages.
 */
export async function answerFarmerAssistantQuery(
  farmerId: string,
  question: string,
  lang: "en" | "ta" = "en"
): Promise<AIConversationResponse> {
  const q = question.toLowerCase();
  const isTamil = lang === "ta" || /[\u0B80-\u0BFF]/.test(question);

  // Cautious agricultural disease/pesticide guard (SRS & Trust Rule)
  if (
    q.includes("pesticide") ||
    q.includes("disease") ||
    q.includes("insect") ||
    q.includes("spray") ||
    q.includes("பூச்சி") ||
    q.includes("நோய்")
  ) {
    return {
      answer: isTamil
        ? "பயிர் நோய் அல்லது பூச்சிக்கொல்லி பயன்பாட்டிற்கு, அருகிலுள்ள வேளாண்மை விரிவாக்க மையம் அல்லது சான்றளிக்கப்பட்ட வேளாண் வல்லுநரின் ஆலோசனையைப் பெறுமாறு பரிந்துரைக்கிறோம். தவறான அளவுகள் பயிருக்கு சேதம் விளைவிக்கலாம்."
        : "For crop disease or pesticide guidance, please consult your local Agricultural Extension Officer or a certified agronomist before applying treatments. FARMORA does not invent chemical dosages.",
      dataSourcesUsed: ["General Agricultural Safety Guidance"],
      suggestedActions: [{ label: "Help & Support", href: "/support" }],
      isAdvisory: true,
    };
  }

  const ctx = await getAuthorizedFarmContext(farmerId);
  const selling = computeSmartSellingAdvice(ctx);
  const profit = analyzeFarmProfit(ctx);
  const buyers = analyzeBuyerOffers(ctx);
  const actionPlan = generateDailyFarmActionPlan(ctx);

  // Stock / Inventory query
  if (
    q.includes("stock") ||
    q.includes("inventory") ||
    q.includes("கையிருப்பு")
  ) {
    const summary = ctx.products
      .map((p) => `${p.name}: ${p.stockQty} ${p.unit}`)
      .join(", ");
    return {
      answer:
        ctx.products.length === 0
          ? isTamil
            ? "உங்கள் கணக்கில் இன்னும் பொருட்கள் எதுவும் சேர்க்கப்படவில்லை."
            : "You have no products listed in your inventory yet."
          : isTamil
          ? `உங்கள் தற்போதைய கையிருப்பு (${ctx.products.length} பொருட்கள்): ${summary}.`
          : `Your current inventory (${ctx.products.length} products): ${summary}.`,
      dataSourcesUsed: ["Actual Product Inventory"],
      suggestedActions: [
        { label: "Manage Inventory", href: "/farmer/products" },
      ],
      isAdvisory: true,
    };
  }

  // Buyer offers query
  if (
    q.includes("buyer") ||
    q.includes("offer") ||
    q.includes("negotiate") ||
    q.includes("வாங்குபவர்") ||
    q.includes("சலுகை")
  ) {
    if (buyers.length === 0) {
      return {
        answer: isTamil
          ? "தற்போது நிலுவையில் உள்ள வாங்குபவர் சலுகைகள் எதுவும் இல்லை."
          : "You currently have no pending B2B buyer offers awaiting response.",
        dataSourcesUsed: ["BuyerOffer Records"],
        suggestedActions: [{ label: "View Buyer Offers", href: "/farmer/offers" }],
        isAdvisory: true,
      };
    }
    const top = buyers[0];
    return {
      answer: isTamil
        ? `உங்களிடம் ${buyers.length} வாங்குபவர் சலுகை(கள்) உள்ளன. சிறந்த நிகர வருமானம்: ${top.buyerName} — ${top.productName} (${top.requestedQty} ${top.unit} @ ₹${top.offeredPrice}), நிகர மதிப்பு சுமார் ₹${top.netEarnings}.`
        : `You have ${buyers.length} active buyer offer(s). Top net option: ${top.buyerName} for ${top.requestedQty} ${top.unit} of ${top.productName} at ₹${top.offeredPrice}/${top.unit} (est. net ₹${top.netEarnings} after est. ₹${top.estTransportCost} transport).`,
      dataSourcesUsed: ["BuyerOffer", "Estimated Transport Model"],
      suggestedActions: [{ label: "Review Buyer Offers", href: "/farmer/offers" }],
      isAdvisory: true,
    };
  }

  // Selling / Price / Market query
  if (
    q.includes("sell") ||
    q.includes("price") ||
    q.includes("mandi") ||
    q.includes("market") ||
    q.includes("விற்க") ||
    q.includes("விலை") ||
    q.includes("சந்தை")
  ) {
    if (!selling) {
      return {
        answer: isTamil
          ? "விற்பனை ஆலோசனை வழங்க முதலில் உங்கள் பொருட்களைப் பட்டியலிடவும்."
          : "Add at least one product to receive market-backed selling advice.",
        dataSourcesUsed: ["Product Catalog"],
        suggestedActions: [{ label: "Add Product", href: "/farmer/products" }],
        isAdvisory: true,
      };
    }

    return {
      answer: isTamil
        ? `${selling.productName} (${selling.availableStock} ${selling.unit} கையிருப்பு): ${
            selling.marketAverage
              ? `சந்தை சராசரி ₹${selling.marketAverage}/${selling.unit}. பரிந்துரைக்கப்பட்ட வரம்பு ${selling.recommendedRange}.`
              : "சந்தை தரவு இல்லை."
          } சிறந்த வழி: ${selling.bestOption?.channel || "நேரடி விற்பனை"} (நிகர மதிப்பு சுமார் ₹${
            selling.bestOption?.estimatedNetProfit ?? 0
          }).`
        : `${selling.productName} (${selling.availableStock} ${selling.unit} in stock): ${selling.explanation} Recommendation: ${selling.recommendation.replaceAll(
            "_",
            " "
          )}.`,
      dataSourcesUsed: [
        "Actual Inventory",
        selling.dataSourceLabel,
        "Calculated Net Estimate",
      ],
      suggestedActions: [
        { label: "Market Intelligence", href: "/farmer/market-intelligence" },
        { label: "View Buyer Offers", href: "/farmer/offers" },
      ],
      isAdvisory: true,
    };
  }

  // Profit / Finance / Loss query
  if (
    q.includes("profit") ||
    q.includes("earn") ||
    q.includes("expense") ||
    q.includes("cost") ||
    q.includes("லாபம்") ||
    q.includes("வருமானம்") ||
    q.includes("செலவு")
  ) {
    const topCrop = [...profit.cropProfitability].sort(
      (a, b) => b.netProfit - a.netProfit
    )[0];
    return {
      answer: isTamil
        ? `உங்கள் மொத்த விற்பனை ₹${profit.totalRevenue.toFixed(
            0
          )}, பதிவு செய்யப்பட்ட செலவு ₹${profit.totalExpenses.toFixed(
            0
          )}, நிகர லாபம் ₹${profit.netProfit.toFixed(0)} (${
            profit.profitMarginPct
          }%).${
            topCrop
              ? ` அதிக லாபம் தரும் பயிர்: ${topCrop.productName} (₹${topCrop.netProfit}).`
              : ""
          }`
        : `Recorded revenue is ₹${profit.totalRevenue.toFixed(
            0
          )} with ₹${profit.totalExpenses.toFixed(
            0
          )} in logged expenses, giving a net profit of ₹${profit.netProfit.toFixed(
            0
          )} (${profit.profitMarginPct}% margin).${
            topCrop
              ? ` Most profitable crop: ${topCrop.productName} (₹${topCrop.netProfit} net).`
              : ""
          }`,
      dataSourcesUsed: ["Actual OrderItem Revenue", "Recorded FarmerExpense"],
      suggestedActions: [
        { label: "Open Profit Analytics", href: "/farmer/profit" },
      ],
      isAdvisory: true,
    };
  }

  // Harvest / Demand / Today's plan query
  if (
    q.includes("harvest") ||
    q.includes("demand") ||
    q.includes("today") ||
    q.includes("tomorrow") ||
    q.includes("அறுவடை") ||
    q.includes("இன்று")
  ) {
    const topActions = actionPlan
      .slice(0, 3)
      .map((a, i) => `${i + 1}. [${a.priority}] ${a.title}`)
      .join(" ");
    return {
      answer: isTamil
        ? `இன்றைய முக்கிய நடவடிக்கைகள்: ${topActions || "அனைத்தும் சீராக உள்ளன."}`
        : `Today's Top Farm Priorities: ${
            topActions || "Everything is on track with no urgent blockers."
          }`,
      dataSourcesUsed: [
        "Orders",
        "BuyerOffer",
        "HarvestPlan",
        "Product Inventory",
      ],
      suggestedActions: [
        { label: "Harvest Planner", href: "/farmer/harvest-planner" },
        { label: "Demand Forecasting", href: "/farmer/demand-forecasting" },
      ],
      isAdvisory: true,
    };
  }

  // Comprehensive summary
  return {
    answer: isTamil
      ? `பண்ணை சுருக்கம்: ${ctx.products.length} பொருட்கள், ${buyers.length} நிலுவை சலுகைகள், நிகர லாபம் ₹${profit.netProfit.toFixed(
          0
        )}. இன்றைய முதல் பணி: ${actionPlan[0]?.title || "சந்தை விலையைச் சரிபார்க்கவும்"}.`
      : `Farm Intelligence Summary: ${ctx.products.length} products listed, ${buyers.length} active B2B offer(s), ₹${profit.netProfit.toFixed(
          0
        )} net profit on ₹${profit.totalRevenue.toFixed(
          0
        )} sales. Top priority today: ${
          actionPlan[0]?.title || "Monitor regional market prices."
        }`,
    dataSourcesUsed: [
      "Product Inventory",
      "BuyerOffer",
      "OrderItem & FarmerExpense",
      "HarvestPlan",
    ],
    suggestedActions: [
      { label: "Open AI Workspace", href: "/farmer/intelligence" },
      { label: "Market Intelligence", href: "/farmer/market-intelligence" },
    ],
    isAdvisory: true,
  };
}
