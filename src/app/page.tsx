import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Sprout,
  Star,
  Tractor,
  TrendingUp,
  Truck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ProductCard } from "@/components/ui/ProductCard";
import { MarketMap } from "@/components/ui/MarketMap";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, activeProducts, farmers, markets] = await Promise.all([
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        _count: { select: { products: { where: { status: "ACTIVE" } } } },
      },
    }),
    prisma.product.findMany({
      where: {
        status: "ACTIVE",
        farmer: { verificationStatus: "APPROVED" },
      },
      include: {
        category: true,
        farmer: {
          select: { id: true, farmName: true, district: true },
        },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.farmerProfile.findMany({
      where: { verificationStatus: "APPROVED" },
      include: {
        _count: { select: { products: { where: { status: "ACTIVE" } } } },
      },
      orderBy: { rating: "desc" },
    }),
    prisma.market.findMany({ where: { isActive: true } }),
  ]);

  const vegetables = activeProducts
    .filter((p) => p.category.slug === "vegetables")
    .slice(0, 4);
  const fruits = activeProducts
    .filter((p) => p.category.slug === "fruits")
    .slice(0, 4);
  const greens = activeProducts
    .filter((p) => p.category.slug === "greens")
    .slice(0, 4);
  const trending = activeProducts.filter((p) => p.isTrending).slice(0, 4);
  const bestSellers = activeProducts.filter((p) => p.isBestSeller).slice(0, 4);
  const specialOffers = activeProducts
    .filter((p) => p.compareAtPrice && p.compareAtPrice > p.price)
    .slice(0, 4);

  const mapPins = [
    ...farmers.map((f) => ({
      id: f.id,
      name: f.farmName,
      type: "FARM" as const,
      district: f.district,
      subtitle: `${f.farmingMethod} • ${f._count.products} active listings`,
      lat: f.latitude,
      lng: f.longitude,
    })),
    ...markets.map((m) => ({
      id: m.id,
      name: m.name,
      type: "MARKET" as const,
      district: m.district,
      subtitle: m.dataSource,
      lat: m.latitude,
      lng: m.longitude,
    })),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="max-w-7xl mx-auto px-4 pt-6 pb-8">
          <div className="relative rounded-3xl overflow-hidden bg-[#0F4D2E] text-white shadow-lg">
            <div className="absolute inset-0">
              <img
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1600&q=80"
                alt="Fresh farm harvest basket"
                className="w-full h-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0F4D2E] via-[#0F4D2E]/90 to-[#0F4D2E]/40" />
            </div>

            <div className="relative z-10 px-6 py-12 sm:px-12 sm:py-16 lg:py-20 max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-xs border border-white/20 text-xs font-medium text-[#FFF8E6]">
                <Sprout className="w-4 h-4 text-[#FFC20E]" />
                From Our Farms to Your Home
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
                Fresh Produce,
                <br />
                Direct from Farmers.
              </h1>

              <p className="text-base sm:text-lg text-[#FFF8E6]/90 max-w-xl">
                Locally grown. Freshly delivered. Connect directly with verified
                Tamil Nadu farmers for daily household baskets or bulk
                Pazhamudhir supplies.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 bg-[#FFC20E] hover:bg-[#f0b400] text-[#0F4D2E] font-semibold px-6 py-3 rounded-xl text-sm sm:text-base shadow-md transition-all"
                >
                  Explore Products
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/business"
                  className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/30 text-white font-medium px-5 py-3 rounded-xl text-sm sm:text-base transition-all"
                >
                  <Building2 className="w-4 h-4 text-[#FFC20E]" />
                  Pazhamudhir Bulk Portal
                </Link>
              </div>

              <div className="flex flex-wrap gap-3 pt-3 text-xs text-[#FFF8E6]/85">
                <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
                  <Leaf className="w-3.5 h-3.5 text-[#4CAF50]" /> Fresh
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
                  <MapPin className="w-3.5 h-3.5 text-[#FFC20E]" /> Local
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
                  <Sprout className="w-3.5 h-3.5 text-[#4CAF50]" /> Sustainable
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#FFC20E]" /> Trusted
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 1. EXPLORE CATEGORIES */}
        <section className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0F4D2E]">
                Explore Categories
              </h2>
              <p className="text-xs sm:text-sm text-[#5C6B61]">
                Harvested at dawn and sorted by farm category
              </p>
            </div>
            <Link
              href="/shop"
              className="text-sm font-semibold text-[#0F4D2E] hover:text-[#4CAF50] inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                className="group bg-[#FFF8E6] hover:bg-[#E8F5E9] border border-[#E6E1D3] hover:border-[#4CAF50]/40 rounded-2xl p-4 text-center transition-all"
              >
                <div className="w-11 h-11 mx-auto rounded-xl bg-white text-[#0F4D2E] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <Sprout className="w-5 h-5 text-[#4CAF50]" />
                </div>
                <h3 className="text-sm font-semibold text-[#0F4D2E] mt-3 line-clamp-1">
                  {cat.name}
                </h3>
                <p className="text-[11px] text-[#5C6B61] mt-0.5">
                  {cat._count.products} items
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* 2. FRESH VEGETABLES */}
        <section className="max-w-7xl mx-auto px-4 py-8">
          <SectionHeader
            title="Fresh Vegetables"
            subtitle="Vine-ripened & crisp daily farm vegetables"
            href="/shop?category=vegetables"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {vegetables.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>

        {/* 3. SEASONAL FRUITS */}
        <section className="max-w-7xl mx-auto px-4 py-8">
          <SectionHeader
            title="Seasonal Fruits"
            subtitle="Carbide-free orchard fruits & tender coconuts"
            href="/shop?category=fruits"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {fruits.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>

        {/* 4. FRESH GREENS */}
        <section className="max-w-7xl mx-auto px-4 py-8">
          <SectionHeader
            title="Fresh Greens"
            subtitle="Morning-cut keerai, palak & aromatic herbs"
            href="/shop?category=greens"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {greens.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>

        {/* 5. SHOP FROM NEARBY FARMERS + LOCATION INTELLIGENCE MAP */}
        <section className="max-w-7xl mx-auto px-4 py-10">
          <div className="bg-[#FFF8E6]/70 border border-[#E6E1D3] rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#0F4D2E]">
                  Shop from Nearby Farmers
                </h2>
                <p className="text-xs sm:text-sm text-[#5C6B61]">
                  Verified local growers and regional mandis around your district
                </p>
              </div>
              <Link
                href="/shop"
                className="text-sm font-semibold text-[#0F4D2E] inline-flex items-center gap-1"
              >
                Browse All Farms <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {farmers.map((farmer) => (
                <Link
                  key={farmer.id}
                  href={`/shop?district=${encodeURIComponent(farmer.district)}`}
                  className="bg-white rounded-2xl border border-[#E6E1D3] p-5 hover:border-[#4CAF50] hover:shadow-sm transition-all flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E8F5E9] text-[#0F4D2E]">
                        <CheckCircle2 className="w-3 h-3 text-[#4CAF50]" />
                        Verified Farm
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B4E2E]">
                        <Star className="w-3.5 h-3.5 fill-[#FFC20E] text-[#FFC20E]" />
                        {farmer.rating.toFixed(1)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#0F4D2E] mt-3">
                      {farmer.farmName}
                    </h3>
                    <p className="text-xs text-[#5C6B61] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#4CAF50]" />
                      {farmer.location}, {farmer.district}
                    </p>
                    <p className="text-xs text-[#5C6B61] mt-2 line-clamp-2">
                      {farmer.description}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#F2EFE4] flex items-center justify-between text-xs font-medium text-[#0F4D2E]">
                    <span>{farmer.farmingMethod}</span>
                    <span>{farmer._count.products} products →</span>
                  </div>
                </Link>
              ))}
            </div>

            <MarketMap pins={mapPins} />
          </div>
        </section>

        {/* 6. TRENDING PRODUCTS */}
        <section className="max-w-7xl mx-auto px-4 py-8">
          <SectionHeader
            title="Trending Products"
            subtitle="Most ordered across Coimbatore & Thanjavur this week"
            href="/shop?trending=true"
            icon={<TrendingUp className="w-5 h-5 text-[#4CAF50]" />}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {trending.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>

        {/* 7. BEST SELLERS */}
        <section className="max-w-7xl mx-auto px-4 py-8">
          <SectionHeader
            title="Best Sellers"
            subtitle="Household staples & Pazhamudhir favorites"
            href="/shop?bestSeller=true"
            icon={<Award className="w-5 h-5 text-[#FFC20E]" />}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>

        {/* 8. SPECIAL OFFERS */}
        <section className="max-w-7xl mx-auto px-4 py-8">
          <SectionHeader
            title="Special Harvest Offers"
            subtitle="Direct farm savings compared to retail market prices"
            href="/shop"
            icon={<Sparkles className="w-5 h-5 text-[#FFC20E]" />}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {specialOffers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>

        {/* 9. WHY CHOOSE FARMORA? */}
        <section className="max-w-7xl mx-auto px-4 py-10">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-2xl font-bold text-[#0F4D2E]">
              Why Choose FARMORA?
            </h2>
            <p className="text-sm text-[#5C6B61] mt-1">
              Built as an intelligent agricultural ecosystem — transparent for
              farmers, fresher for homes, and reliable for retailers.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: <Tractor className="w-6 h-6 text-[#0F4D2E]" />,
                title: "Direct Farm Origin",
                desc: "Every listing is linked to a verified farmer with transparent harvest location.",
              },
              {
                icon: <TrendingUp className="w-6 h-6 text-[#4CAF50]" />,
                title: "Fair Mandi Intelligence",
                desc: "Farmers see nearby market rates and set their own fair selling prices.",
              },
              {
                icon: <Clock className="w-6 h-6 text-[#6B4E2E]" />,
                title: "Dawn-to-Doorstep",
                desc: "Morning harvest slots ensure greens and vegetables stay crisp longer.",
              },
              {
                icon: <Building2 className="w-6 h-6 text-[#0F4D2E]" />,
                title: "B2B Pazhamudhir Ready",
                desc: "Dedicated wholesale pricing tiers and crate-ready bulk fulfillment.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-white rounded-2xl border border-[#E6E1D3] p-6 shadow-xs"
              >
                <div className="w-12 h-12 rounded-xl bg-[#FFF8E6] flex items-center justify-center mb-4">
                  {item.icon}
                </div>
                <h3 className="text-base font-semibold text-[#0F4D2E]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#5C6B61] mt-1.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 10. HOW IT WORKS */}
        <section className="max-w-7xl mx-auto px-4 py-8">
          <div className="bg-[#0F4D2E] text-white rounded-3xl p-8 sm:p-10">
            <h2 className="text-2xl font-bold text-center">How FARMORA Works</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
              {[
                {
                  step: "01",
                  title: "Farmers List Morning Harvest",
                  desc: "Verified farms publish available stock with live local market price guidance.",
                  icon: <Sprout className="w-5 h-5 text-[#FFC20E]" />,
                },
                {
                  step: "02",
                  title: "Homes & Shops Order Direct",
                  desc: "Choose household quantities or Pazhamudhir bulk crates with transparent pricing.",
                  icon: <Truck className="w-5 h-5 text-[#FFC20E]" />,
                },
                {
                  step: "03",
                  title: "Tracked Farm-to-Home Delivery",
                  desc: "Real-time order milestones from farm packing to doorstep delivery.",
                  icon: <ShieldCheck className="w-5 h-5 text-[#FFC20E]" />,
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="bg-white/10 border border-white/15 rounded-2xl p-6 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#FFC20E] tracking-widest">
                      STEP {s.step}
                    </span>
                    {s.icon}
                  </div>
                  <h3 className="text-base font-semibold">{s.title}</h3>
                  <p className="text-xs text-[#FFF8E6]/80 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
  href,
  icon,
}: {
  title: string;
  subtitle: string;
  href: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5">
      <div>
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F4D2E]">
            {title}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#5C6B61] mt-0.5">{subtitle}</p>
      </div>
      <Link
        href={href}
        className="text-sm font-semibold text-[#0F4D2E] hover:text-[#4CAF50] inline-flex items-center gap-1 shrink-0"
      >
        Explore <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
