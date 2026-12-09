import React from "react";
import Link from "next/link";

interface FarmoraLogoProps {
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  variant?: "light" | "dark";
  href?: string;
}

export function FarmoraLogo({
  size = "md",
  variant = "light",
  href = "/",
}: FarmoraLogoProps) {
  const heightClass =
    size === "sm" ? "h-10" : size === "lg" ? "h-16" : "h-12";

  const content = (
    <div
      className={`inline-flex items-center select-none ${
        variant === "dark" ? "bg-white px-2.5 py-1.5 rounded-xl shadow-xs" : ""
      }`}
    >
      <img
        src="/images/farmora-logo.jpg"
        alt="FARMORA — Farm to Home, Fresh to You"
        className={`${heightClass} w-auto object-contain`}
      />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="focus:outline-none inline-flex items-center">
        {content}
      </Link>
    );
  }
  return content;
}
