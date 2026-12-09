export interface MarketPricePoint {
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  recordedAt: Date | string;
  marketName?: string;
}

export interface PriceSuggestionResult {
  available: boolean;
  reason?: string;
  currentFarmerPrice: number;
  marketAverage: number | null;
  marketMin: number | null;
  marketMax: number | null;
  trendPercent: number;
  trendDirection: "UP" | "DOWN" | "STABLE";
  suggestedMin: number | null;
  suggestedMax: number | null;
  positioning: "BELOW_MARKET" | "COMPETITIVE" | "PREMIUM" | "UNAVAILABLE";
  explanation: string;
}

/**
 * Computes a transparent, advisory-only selling price range from verified/reference
 * market price records. Never modifies a farmer's price automatically.
 */
export function computePriceSuggestion(
  currentFarmerPrice: number,
  pricePoints: MarketPricePoint[]
): PriceSuggestionResult {
  if (!pricePoints || pricePoints.length === 0) {
    return {
      available: false,
      reason: "No market price reference data is available for this product yet.",
      currentFarmerPrice,
      marketAverage: null,
      marketMin: null,
      marketMax: null,
      trendPercent: 0,
      trendDirection: "STABLE",
      suggestedMin: null,
      suggestedMax: null,
      positioning: "UNAVAILABLE",
      explanation:
        "Market reference data is unavailable for this item. You have full control to set your selling price based on harvest cost and local demand.",
    };
  }

  const sorted = [...pricePoints].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  );

  const latestSlice = sorted.slice(-Math.min(5, sorted.length));
  const marketAverage = Math.round(
    latestSlice.reduce((sum, p) => sum + p.avgPrice, 0) / latestSlice.length
  );
  const marketMin = Math.round(Math.min(...latestSlice.map((p) => p.minPrice)));
  const marketMax = Math.round(Math.max(...latestSlice.map((p) => p.maxPrice)));

  let trendPercent = 0;
  if (sorted.length >= 2) {
    const earliest = sorted[0].avgPrice;
    const latest = sorted[sorted.length - 1].avgPrice;
    if (earliest > 0) {
      trendPercent = Number((((latest - earliest) / earliest) * 100).toFixed(1));
    }
  }

  const trendDirection: "UP" | "DOWN" | "STABLE" =
    trendPercent > 2 ? "UP" : trendPercent < -2 ? "DOWN" : "STABLE";

  // Advisory band: 95% to 108% of market average (adjusted slightly for upward trend)
  const trendAdj = trendDirection === "UP" ? 1.03 : trendDirection === "DOWN" ? 0.98 : 1;
  const suggestedMin = Math.max(1, Math.round(marketAverage * 0.94 * trendAdj));
  const suggestedMax = Math.max(suggestedMin + 2, Math.round(marketAverage * 1.08 * trendAdj));

  let positioning: PriceSuggestionResult["positioning"] = "COMPETITIVE";
  if (currentFarmerPrice < suggestedMin) {
    positioning = "BELOW_MARKET";
  } else if (currentFarmerPrice > suggestedMax) {
    positioning = "PREMIUM";
  }

  const trendText =
    trendDirection === "UP"
      ? `up ${Math.abs(trendPercent)}%`
      : trendDirection === "DOWN"
      ? `down ${Math.abs(trendPercent)}%`
      : "stable";

  const explanation =
    positioning === "COMPETITIVE"
      ? `Your price (₹${currentFarmerPrice}) sits right inside the competitive ₹${suggestedMin}–₹${suggestedMax} range. Nearby markets average ₹${marketAverage} with a ${trendText} trend.`
      : positioning === "BELOW_MARKET"
      ? `Your price (₹${currentFarmerPrice}) is below the ₹${suggestedMin}–₹${suggestedMax} reference band. Nearby markets average ₹${marketAverage} (${trendText}), so you may have room to improve margins.`
      : `Your price (₹${currentFarmerPrice}) is above the ₹${suggestedMin}–₹${suggestedMax} reference band (avg ₹${marketAverage}, ${trendText}). This works best for certified organic or premium-graded harvests.`;

  return {
    available: true,
    currentFarmerPrice,
    marketAverage,
    marketMin,
    marketMax,
    trendPercent,
    trendDirection,
    suggestedMin,
    suggestedMax,
    positioning,
    explanation,
  };
}
