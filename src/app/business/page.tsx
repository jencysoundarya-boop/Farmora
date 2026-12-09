"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CalendarClock,
  Handshake,
  Loader2,
  PackageCheck,
  RefreshCw,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ProductCard, ProductCardData } from "@/components/ui/ProductCard";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import { formatShortDate, parseImages } from "@/lib/format";

interface PastOrder {
  id: string;
  orderNumber: string;
  total: number;
  fulfillmentStatus: string;
  createdAt: string;
  items: Array<{
    productId: string;
    productNameSnapshot: string;
    quantity: number;
  }>;
}

interface UpcomingHarvest {
  id: string;
  productName: string;
  cropVariety?: string | null;
  expectedDate: string;
  expectedQty: number;
  unit: string;
  location: string;
  indicativePrice: number;
  status: string;
  farmer: { id: string; farmName: string; district: string };
}

interface BusinessOffer {
  id: string;
  offerNumber: string;
  productName: string;
  unit: string;
  requestedQty: number;
  offeredPricePerUnit: number;
  totalValue: number;
  status: string;
  farmer: { farmName: string };
}

export default function BusinessBuyerPage() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const router = useRouter();

  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [pastOrders, setPastOrders] = useState<PastOrder[]>([]);
  const [upcomingHarvests, setUpcomingHarvests] = useState<UpcomingHarvest[]>([]);
  const [myOffers, setMyOffers] = useState<BusinessOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  // Offer submission modal state
  const [offerProduct, setOfferProduct] = useState<ProductCardData | null>(null);
  const [offerQty, setOfferQty] = useState("50");
  const [offerPrice, setOfferPrice] = useState("");
  const [offerLocation, setOfferLocation] = useState("Peelamedu Hub, Coimbatore");
  const [offerMsg, setOfferMsg] = useState("");

  const loadAll = () => {
    Promise.all([
      fetch("/api/products").then((r) => r.json()),
      fetch("/api/orders").then((r) => (r.ok ? r.json() : { orders: [] })),
      fetch("/api/farmer/harvest-plans").then((r) =>
        r.ok ? r.json() : { plans: [] }
      ),
      fetch("/api/farmer/offers").then((r) =>
        r.ok ? r.json() : { offers: [] }
      ),
    ])
      .then(([prodData, orderData, harvestData, offerData]) => {
        setProducts(prodData.products || []);
        setPastOrders(orderData.orders || []);
        setUpcomingHarvests(harvestData.plans || []);
        setMyOffers(offerData.offers || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleQuickReorder = (order: PastOrder) => {
    let addedCount = 0;
    const skipped: string[] = [];
    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const item of order.items) {
      const liveProd = productMap.get(item.productId);
      if (!liveProd || liveProd.stockQty <= 0) {
        skipped.push(item.productNameSnapshot);
        continue;
      }
      const safeQty = Math.min(item.quantity, liveProd.stockQty);
      addItem(
        {
          productId: liveProd.id,
          name: liveProd.name,
          slug: liveProd.slug,
          unit: liveProd.unit,
          price: liveProd.price,
          bulkPrice: liveProd.bulkPrice,
          bulkMinQty: liveProd.bulkMinQty,
          stockQty: liveProd.stockQty,
          image: parseImages(liveProd.imagesJson)[0],
          farmName: liveProd.farmer.farmName,
        },
        safeQty
      );
      addedCount += 1;
    }

    if (addedCount > 0) {
      setNotice(
        skipped.length > 0
          ? `Added ${addedCount} items with live stock. Unavailable: ${skipped.join(", ")}.`
          : `Added all ${addedCount} items from ${order.orderNumber} to your cart.`
      );
      router.push("/cart");
    } else {
      setNotice("Items from this past order are currently out of stock.");
    }
  };

  const handleExpressInterest = async (plan: UpcomingHarvest) => {
    if (!user) {
      router.push("/login?redirect=/business");
      return;
    }
    const qtyStr = window.prompt(
      `Enter requested quantity (${plan.unit}) for upcoming "${plan.productName}" (Est. ${plan.expectedQty} ${plan.unit}):`,
      "50"
    );
    if (!qtyStr) return;
    const res = await fetch("/api/farmer/harvest-plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "EXPRESS_INTEREST",
        harvestPlanId: plan.id,
        requestedQty: Number(qtyStr),
        isPreOrder: true,
        message: `Pre-order interest for ${qtyStr} ${plan.unit}`,
      }),
    });
    if (res.ok) {
      setNotice(
        `Pre-order interest submitted to ${plan.farmer.farmName} for ${plan.productName}!`
      );
    }
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerProduct) return;
    if (!user) {
      router.push("/login?redirect=/business");
      return;
    }
    const res = await fetch("/api/farmer/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        farmerId: offerProduct.farmer.id,
        productId: offerProduct.id,
        productName: offerProduct.name,
        unit: offerProduct.unit,
        requestedQty: Number(offerQty),
        offeredPricePerUnit: Number(offerPrice),
        requiredDeliveryDate: new Date(Date.now() + 86400000 * 2).toISOString(),
        deliveryLocation: offerLocation,
        message: offerMsg,
      }),
    });
    if (res.ok) {
      setOfferProduct(null);
      setOfferMsg("");
      setNotice(`Custom B2B offer sent to ${offerProduct.farmer.farmName}!`);
      loadAll();
    }
  };

  const handleAcceptCounter = async (offerId: string) => {
    const res = await fetch("/api/farmer/offers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ offerId, action: "ACCEPT" }),
    });
    if (res.ok) {
      setNotice("Farmer's counter-offer accepted and converted to an order!");
      loadAll();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 space-y-8">
        {/* B2B Banner */}
        <div className="bg-[#0F4D2E] text-white rounded-3xl p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[#FFC20E] text-[#0F4D2E]">
              <Building2 className="w-3.5 h-3.5" />
              FARMORA Business & Pazhamudhir Portal
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold">
              Wholesale Farm Supply for Pazhamudhir & Retailers
            </h1>
            <p className="text-sm text-[#FFF8E6]/85">
              {user?.businessBuyerProfile
                ? `Welcome, ${user.businessBuyerProfile.businessName} (${user.businessBuyerProfile.businessType}).`
                : "Order crate-ready fresh vegetables, negotiate direct farm offers, and reserve upcoming harvests."}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link href="/cart">
              <Button variant="accent" size="lg">
                <ShoppingCart className="w-4 h-4" /> View Bulk Cart
              </Button>
            </Link>
          </div>
        </div>

        {notice && (
          <div className="bg-[#EAF5EC] border border-[#4CAF50]/40 text-[#0F4D2E] text-xs sm:text-sm px-4 py-3 rounded-xl font-medium">
            {notice}
          </div>
        )}

        {/* Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#FFF8E6] border border-[#E6E1D3] rounded-2xl p-4 flex items-center gap-3">
            <PackageCheck className="w-6 h-6 text-[#0F4D2E]" />
            <div>
              <p className="text-sm font-bold text-[#0F4D2E]">
                Wholesale Tier Pricing
              </p>
              <p className="text-xs text-[#5C6B61]">
                Applied only when supplier MOQ is met
              </p>
            </div>
          </div>
          <div className="bg-[#FFF8E6] border border-[#E6E1D3] rounded-2xl p-4 flex items-center gap-3">
            <Handshake className="w-6 h-6 text-[#4CAF50]" />
            <div>
              <p className="text-sm font-bold text-[#0F4D2E]">
                Direct B2B Price Offers
              </p>
              <p className="text-xs text-[#5C6B61]">
                Negotiate custom bulk rates directly with farmers
              </p>
            </div>
          </div>
          <div className="bg-[#FFF8E6] border border-[#E6E1D3] rounded-2xl p-4 flex items-center gap-3">
            <Truck className="w-6 h-6 text-[#6B4E2E]" />
            <div>
              <p className="text-sm font-bold text-[#0F4D2E]">
                Upcoming Harvest Pre-Orders
              </p>
              <p className="text-xs text-[#5C6B61]">
                Reserve upcoming farm yields ahead of harvest
              </p>
            </div>
          </div>
        </div>

        {/* Upcoming Harvests (Connected to Farmer Harvest Planner) */}
        {upcomingHarvests.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F4D2E] flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-[#4CAF50]" />
                Upcoming Harvests (Reserve Future Supply)
              </h2>
              <Badge variant="popular">Not Yet in Active Stock</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingHarvests.map((hp) => (
                <div
                  key={hp.id}
                  className="border border-[#E6E1D3] rounded-2xl p-4 space-y-2.5 bg-[#FFFDF7]"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="warning">Upcoming Harvest</Badge>
                    <span className="text-xs font-semibold text-[#0F4D2E]">
                      {formatShortDate(hp.expectedDate)}
                    </span>
                  </div>
                  <h3 className="font-bold text-[#0F4D2E]">{hp.productName}</h3>
                  <p className="text-xs text-[#5C6B61]">
                    {hp.farmer.farmName} ({hp.farmer.district}) • Est.{" "}
                    {hp.expectedQty} {hp.unit} • Indicative ₹
                    {hp.indicativePrice}/{hp.unit}
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth
                    onClick={() => handleExpressInterest(hp)}
                  >
                    Express Pre-Order Interest
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* My Active B2B Offers */}
        {myOffers.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0F4D2E] flex items-center gap-2">
              <Handshake className="w-5 h-5 text-[#4CAF50]" />
              My Negotiated Offers
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myOffers.map((ofr) => (
                <div
                  key={ofr.id}
                  className="border border-[#E6E1D3] rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0F4D2E]">
                      {ofr.offerNumber} — {ofr.productName}
                    </p>
                    <p className="text-xs text-[#5C6B61]">
                      {ofr.farmer?.farmName} • {ofr.requestedQty} {ofr.unit} @ ₹
                      {ofr.offeredPricePerUnit} (₹{ofr.totalValue})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="popular">
                      {ofr.status.replaceAll("_", " ")}
                    </Badge>
                    {ofr.status === "COUNTERED_BY_FARMER" && (
                      <Button
                        size="sm"
                        onClick={() => handleAcceptCounter(ofr.id)}
                      >
                        Accept
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Reorder from Past Business Orders */}
        {pastOrders.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#E6E1D3] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F4D2E]">
                Recent Orders & Quick Reorder
              </h2>
              <Link
                href="/orders"
                className="text-xs font-semibold text-[#0F4D2E] hover:underline"
              >
                Full Order History →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pastOrders.slice(0, 2).map((order) => (
                <div
                  key={order.id}
                  className="border border-[#E6E1D3] rounded-xl p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-[#0F4D2E]">
                        {order.orderNumber}
                      </p>
                      <Badge variant="neutral">
                        {order.fulfillmentStatus}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#5C6B61] mt-0.5">
                      {formatShortDate(order.createdAt)} • {order.items.length}{" "}
                      items • ₹{order.total}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleQuickReorder(order)}
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reorder
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Submit Offer Modal */}
        {offerProduct && (
          <form
            onSubmit={handleSubmitOffer}
            className="bg-white rounded-2xl border-2 border-[#0F4D2E] p-6 space-y-4 shadow-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F4D2E]">
                Submit Bulk Offer — {offerProduct.name} (
                {offerProduct.farmer.farmName})
              </h2>
              <button
                type="button"
                onClick={() => setOfferProduct(null)}
                className="text-xs text-[#5C6B61] underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="number"
                required
                min={1}
                placeholder={`Qty (${offerProduct.unit})`}
                value={offerQty}
                onChange={(e) => setOfferQty(e.target.value)}
                className="border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Offered Price / unit (₹)"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                className="border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Delivery Location"
                value={offerLocation}
                onChange={(e) => setOfferLocation(e.target.value)}
                className="border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Message to farmer (grading, crate specs, etc.)"
              value={offerMsg}
              onChange={(e) => setOfferMsg(e.target.value)}
              className="w-full border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
            />
            <Button type="submit">Send B2B Offer</Button>
          </form>
        )}

        {/* Bulk Product Grid with Offer CTA */}
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0F4D2E]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((p) => (
              <div key={p.id} className="space-y-2">
                <ProductCard product={p} bulkMode />
                <button
                  type="button"
                  onClick={() => {
                    setOfferProduct(p);
                    setOfferPrice(String(p.bulkPrice || p.price));
                  }}
                  className="w-full py-1.5 rounded-xl border border-[#E6E1D3] bg-white hover:bg-[#FFF8E6] text-xs font-semibold text-[#0F4D2E] cursor-pointer"
                >
                  Negotiate Custom Offer
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
