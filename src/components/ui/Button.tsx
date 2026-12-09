import React from "react";
import { Loader2 } from "lucide-react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "accent" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  className = "",
  children,
  disabled,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0F4D2E]/40 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";

  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-[#0F4D2E] text-white hover:bg-[#0A3821] shadow-sm active:scale-[0.99]",
    secondary:
      "bg-white text-[#0F4D2E] border border-[#0F4D2E]/30 hover:border-[#0F4D2E] hover:bg-[#FFF8E6]",
    accent:
      "bg-[#FFC20E] text-[#0F4D2E] font-semibold hover:bg-[#f0b400] shadow-sm active:scale-[0.99]",
    danger:
      "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100",
    ghost: "bg-transparent text-[#0F4D2E] hover:bg-[#0F4D2E]/5",
  };

  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "text-xs px-3 py-1.5",
    md: "text-sm px-4 py-2.5",
    lg: "text-base px-6 py-3",
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
