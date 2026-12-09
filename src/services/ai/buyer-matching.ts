import type { FarmContextData } from "./context";

export interface BuyerMatchAnalysis {
  offerId: string;
  offerNumber: string;
  buyerName: string;
  productName: string;
  requestedQty: number;
  unit: string;
  offeredPrice: number;
  grossValue: number;
  estTransportCost: number;
  netEarnings: number;
  marketAvgPrice: number | null;
  vsMarketLabel: string;
  isRepeatBuyer: boolean;
  draftCounterMessage: string;
  suggestedCounterPrice: number | null;
}

export function analyzeBuyerOffers(ctx: FarmContextData): BuyerMatchAnalysis[] {
  const buyerOrderCounts = new Map<string, number>();
  for (const item of ctx.orderItems) {
    buyerOrderCounts.set(
      item.order.buyerId,
      (buyerOrderCounts.get(item.order.buyerId) || 0) + 1
    );
  }

  const latestMarketAvg = new Map<string, number>();
  for (const mp of ctx.marketPrices) {
    latestMarketAvg.set(mp.productName, mp.avgPrice);
  }

  return ctx.offers
    .filter((o) =>
      ["NEW", "COUNTERED_BY_BUYER", "COUNTERED_BY_FARMER"].includes(o.status)
    )
    .map((o) => {
      const mAvg = latestMarketAvg.get(o.productName) ?? null;
      const estTransportCost = 350;
      const netEarnings = Math.round(o.totalValue - estTransportCost);
      const isRepeatBuyer = (buyerOrderCounts.get(o.buyerId) || 0) > 0;

      let vsMarketLabel = "No market benchmark";
      let suggestedCounterPrice: number | null = null;
      if (mAvg !== null) {
        const diff = o.offeredPricePerUnit - mAvg;
        vsMarketLabel =
          diff >= 0
            ? `₹${diff}/${o.unit} above market avg`
            : `₹${Math.abs(diff)}/${o.unit} below market avg`;
        if (diff < 0) {
          suggestedCounterPrice = Math.round((o.offeredPricePerUnit + mAvg) / 2);
        }
      }

      const targetP = suggestedCounterPrice ?? o.offeredPricePerUnit;
      const draftCounterMessage =
        suggestedCounterPrice
          ? `Hello ${o.buyerName}, thank you for your ${o.requestedQty} ${o.unit} ${o.productName} offer. Given current market rates (avg ₹${mAvg}/${o.unit}), we can supply Grade-A harvest at ₹${targetP}/${o.unit} for ${o.deliveryLocation}.`
          : `Hello ${o.buyerName}, we confirm availability of ${o.requestedQty} ${o.unit} ${o.productName} at ₹${o.offeredPricePerUnit}/${o.unit}.`;

      return {
        offerId: o.id,
        offerNumber: o.offerNumber,
        buyerName: o.buyerName,
        productName: o.productName,
        requestedQty: o.requestedQty,
        unit: o.unit,
        offeredPrice: o.offeredPricePerUnit,
        grossValue: o.totalValue,
        estTransportCost,
        netEarnings,
        marketAvgPrice: mAvg,
        vsMarketLabel,
        isRepeatBuyer,
        draftCounterMessage,
        suggestedCounterPrice,
      };
    })
    .sort((a, b) => b.netEarnings - a.netEarnings);
}
