import { computePriceSuggestion } from "@/lib/pricing-engine";
import type { FarmContextData } from "./context";

export interface SellingOption {
  channel: string;
  grossPricePerUnit: number;
  grossRevenue: number;
  estimatedExpenses: number;
  estimatedNetProfit: number;
  reliability: "High" | "Medium" | "Advised";
  rationale: string;
}

export interface SellingAdviceResult {
  productName: string;
  unit: string;
  availableStock: number;
  marketDataAvailable: boolean;
  marketAverage: number | null;
  recommendedRange: string | null;
  negotiationTarget: number | null;
  bestOption: SellingOption | null;
  rankedOptions: SellingOption[];
  recommendation: "SELL_NOW" | "NEGOTIATE" | "WAIT_AND_MONITOR" | "INSUFFICIENT_DATA";
  explanation: string;
  assumptions: string[];
  dataSourceLabel: string;
  lastUpdated: string | null;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.max(4, Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))));
}

export function computeSmartSellingAdvice(
  ctx: FarmContextData,
  targetProductName?: string,
  overrideQty?: number
): SellingAdviceResult | null {
  const product = targetProductName
    ? ctx.products.find((p) =>
        p.name.toLowerCase().includes(targetProductName.toLowerCase())
      ) || ctx.products[0]
    : ctx.products[0];

  if (!product) return null;

  const qty = overrideQty && overrideQty > 0 ? overrideQty : Math.max(10, product.stockQty);
  const matchingPrices = ctx.marketPrices.filter(
    (m) => m.productName === product.name
  );

  const suggestion = computePriceSuggestion(
    product.price,
    matchingPrices.map((m) => ({
      avgPrice: m.avgPrice,
      minPrice: m.minPrice,
      maxPrice: m.maxPrice,
      recordedAt: m.recordedAt,
      marketName: m.market.name,
    }))
  );

  const farmLat = ctx.farmer?.latitude ?? 10.6609;
  const farmLng = ctx.farmer?.longitude ?? 77.0048;

  // Latest price per mandi
  const latestByMandi = new Map<string, (typeof matchingPrices)[number]>();
  for (const mp of matchingPrices) {
    latestByMandi.set(mp.marketId, mp);
  }

  const options: SellingOption[] = [];

  // Option 1: Direct FARMORA Catalog Listing
  const directGross = Math.round(qty * product.price);
  const directPackCost = Math.round(qty * 1.5);
  options.push({
    channel: `Direct FARMORA Listing (₹${product.price}/${product.unit})`,
    grossPricePerUnit: product.price,
    grossRevenue: directGross,
    estimatedExpenses: directPackCost,
    estimatedNetProfit: directGross - directPackCost,
    reliability: "High",
    rationale: "Zero middleman fee; direct retail/Pazhamudhir buyer visibility.",
  });

  // Option 2: Active B2B Offers for this product
  const activeOffers = ctx.offers.filter(
    (o) =>
      o.productName === product.name &&
      ["NEW", "COUNTERED_BY_BUYER", "COUNTERED_BY_FARMER"].includes(o.status)
  );
  for (const ofr of activeOffers) {
    const gross = Math.round(qty * ofr.offeredPricePerUnit);
    const estTrans = 380;
    options.push({
      channel: `Buyer Offer: ${ofr.buyerName} (${ofr.offerNumber})`,
      grossPricePerUnit: ofr.offeredPricePerUnit,
      grossRevenue: gross,
      estimatedExpenses: estTrans,
      estimatedNetProfit: gross - estTrans,
      reliability: "High",
      rationale: `Confirmed B2B demand for ${ofr.requestedQty} ${ofr.unit} at ${ofr.deliveryLocation}.`,
    });
  }

  // Option 3: Regional Mandis (ranked by net realization after estimated transport)
  for (const m of latestByMandi.values()) {
    const dist = haversineKm(farmLat, farmLng, m.market.latitude, m.market.longitude);
    const estTransport = Math.round(120 + dist * 12);
    const gross = Math.round(qty * m.avgPrice);
    options.push({
      channel: `${m.market.name} (${dist} km)`,
      grossPricePerUnit: m.avgPrice,
      grossRevenue: gross,
      estimatedExpenses: estTransport,
      estimatedNetProfit: gross - estTransport,
      reliability: "Advised",
      rationale: `Regional mandi benchmark (₹${m.minPrice}–₹${m.maxPrice}) minus est. ₹${estTransport} transport.`,
    });
  }

  const rankedOptions = [...options].sort(
    (a, b) => b.estimatedNetProfit - a.estimatedNetProfit
  );
  const bestOption = rankedOptions[0] || null;

  let recommendation: SellingAdviceResult["recommendation"] = "SELL_NOW";
  if (!suggestion.available) {
    recommendation = "INSUFFICIENT_DATA";
  } else if (
    suggestion.trendDirection === "UP" &&
    suggestion.positioning === "BELOW_MARKET"
  ) {
    recommendation = "NEGOTIATE";
  } else if (suggestion.trendDirection === "UP") {
    recommendation = "WAIT_AND_MONITOR";
  } else {
    recommendation = "SELL_NOW";
  }

  const negotiationTarget =
    suggestion.suggestedMax && suggestion.marketAverage
      ? Math.round((suggestion.marketAverage + suggestion.suggestedMax) / 2)
      : null;

  const latestRecord = matchingPrices[matchingPrices.length - 1];

  return {
    productName: product.name,
    unit: product.unit,
    availableStock: product.stockQty,
    marketDataAvailable: suggestion.available,
    marketAverage: suggestion.marketAverage,
    recommendedRange:
      suggestion.suggestedMin && suggestion.suggestedMax
        ? `₹${suggestion.suggestedMin}–₹${suggestion.suggestedMax}/${product.unit}`
        : null,
    negotiationTarget,
    bestOption,
    rankedOptions: rankedOptions.slice(0, 5),
    recommendation,
    explanation: suggestion.available
      ? `${suggestion.explanation} Top net option for ${qty} ${product.unit}: ${
          bestOption?.channel || "Direct Listing"
        } (est. net ₹${bestOption?.estimatedNetProfit.toLocaleString("en-IN")}).`
      : `No market price reference exists yet for ${product.name}. Showing direct catalog & offer comparisons only.`,
    assumptions: [
      `Transport costs estimated from farm coordinates using standard ₹12/km + ₹120 base.`,
      latestRecord?.isVerifiedSource
        ? `Market prices from verified feed (${latestRecord.sourceLabel}).`
        : `Market prices are development sample references (${latestRecord?.sourceLabel || "N/A"}), not guaranteed live mandi rates.`,
    ],
    dataSourceLabel: latestRecord?.sourceLabel || "Farmer Catalog Only",
    lastUpdated: latestRecord?.recordedAt
      ? new Date(latestRecord.recordedAt).toISOString()
      : null,
  };
}
