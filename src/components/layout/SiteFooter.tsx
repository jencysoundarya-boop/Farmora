import React from "react";
import Link from "next/link";
import { FarmoraLogo } from "@/components/ui/FarmoraLogo";
import { ShieldCheck, Sprout, Truck } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="bg-[#0F4D2E] text-white mt-16 pb-20 sm:pb-8">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-4">
          <FarmoraLogo showTagline variant="dark" />
          <p className="text-xs text-[#FFF8E6]/80 leading-relaxed">
            Intelligent three-sided agricultural marketplace empowering local
            farmers, households, and Pazhamudhir retailers with transparent
            pricing and dawn-fresh harvests.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-[#FFC20E] mb-3">
            Marketplace
          </h4>
          <ul className="space-y-2 text-xs text-[#FFF8E6]/85">
            <li>
              <Link href="/shop" className="hover:text-white">
                Explore Fresh Produce
              </Link>
            </li>
            <li>
              <Link href="/shop?organic=true" className="hover:text-white">
                Certified Organic
              </Link>
            </li>
            <li>
              <Link href="/business" className="hover:text-white">
                Pazhamudhir & Bulk Ordering
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-white">
                Track Your Order
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-[#FFC20E] mb-3">
            Ecosystem Panels
          </h4>
          <ul className="space-y-2 text-xs text-[#FFF8E6]/85">
            <li>
              <Link href="/farmer" className="hover:text-white">
                Farmer Command Center
              </Link>
            </li>
            <li>
              <Link href="/farmer/market-intelligence" className="hover:text-white">
                Live Market Intelligence
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white">
                Enterprise Admin Panel
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-white">
                Onboard Your Farm
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-[#FFC20E]">
            FARMORA Promise
          </h4>
          <div className="flex items-center gap-2 text-xs text-[#FFF8E6]/85">
            <Sprout className="w-4 h-4 text-[#4CAF50] shrink-0" />
            <span>100% Direct Farm Origin</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#FFF8E6]/85">
            <Truck className="w-4 h-4 text-[#FFC20E] shrink-0" />
            <span>Morning Harvest Delivery</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#FFF8E6]/85">
            <ShieldCheck className="w-4 h-4 text-[#4CAF50] shrink-0" />
            <span>Verified Farmers & Fair Mandi Rates</span>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 text-center text-[11px] text-[#FFF8E6]/60">
        © {new Date().getFullYear()} FARMORA Agricultural Technologies. All rights reserved.
      </div>
    </footer>
  );
}
