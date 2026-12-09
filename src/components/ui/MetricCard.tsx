import React from "react";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: "green" | "yellow" | "cream" | "earth";
  trend?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon,
  accent = "green",
  trend,
}: MetricCardProps) {
  const iconBg =
    accent === "yellow"
      ? "bg-[#FFF7D6] text-[#8A5A00]"
      : accent === "earth"
      ? "bg-[#F5F8F4] text-[#6B4E2E]"
      : "bg-[#EAF5EC] text-[#0F4D2E]";

  return (
    <div className="bg-white rounded-2xl border border-[#E8EDE8] p-5 shadow-[0_1px_2px_rgba(15,77,46,0.04)] hover:border-[#4CAF50]/40 transition-colors h-full flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#718078] uppercase tracking-wider">
            {title}
          </p>
          <p className="text-2xl sm:text-3xl font-bold text-[#123F2B] mt-1.5">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-[#718078] mt-1">{subtitle}</p>
          )}
        </div>
        <div className={`p-2.5 rounded-xl shrink-0 ${iconBg}`}>{icon}</div>
      </div>
      {trend && (
        <div className="mt-3 pt-2.5 border-t border-[#E8EDE8] text-xs font-medium text-[#4CAF50]">
          {trend}
        </div>
      )}
    </div>
  );
}
