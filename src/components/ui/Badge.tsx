import React from "react";
import { Leaf, Star } from "lucide-react";

interface BadgeProps {
  variant?:
    | "in_stock"
    | "popular"
    | "out_of_stock"
    | "organic"
    | "warning"
    | "neutral"
    | "success";
  children: React.ReactNode;
  className?: string;
}

export function Badge({
  variant = "neutral",
  children,
  className = "",
}: BadgeProps) {
  const styles: Record<NonNullable<BadgeProps["variant"]>, string> = {
    in_stock: "bg-[#E8F5E9] text-[#0F4D2E] border border-[#4CAF50]/30",
    success: "bg-[#E8F5E9] text-[#0F4D2E] border border-[#4CAF50]/30",
    popular: "bg-[#FFF7D6] text-[#6B4E2E] border border-[#FFC20E]/50",
    warning: "bg-[#FFF7D6] text-[#8A5A00] border border-[#FFC20E]/60",
    out_of_stock: "bg-red-50 text-red-700 border border-red-200",
    organic: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    neutral: "bg-[#FFF8E6] text-[#5C6B61] border border-[#E6E1D3]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[variant]} ${className}`}
    >
      {variant === "in_stock" && (
        <span className="w-1.5 h-1.5 rounded-full bg-[#4CAF50]" />
      )}
      {variant === "out_of_stock" && (
        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
      )}
      {variant === "popular" && <Star className="w-3 h-3 fill-[#FFC20E] text-[#FFC20E]" />}
      {variant === "organic" && <Leaf className="w-3 h-3 text-[#4CAF50]" />}
      {children}
    </span>
  );
}
