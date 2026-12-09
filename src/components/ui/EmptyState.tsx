import React from "react";
import { Sprout } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: EmptyStateProps) {
  return (
    <div className="bg-[#FFF8E6]/70 border border-dashed border-[#D6CEB8] rounded-2xl p-10 text-center flex flex-col items-center justify-center">
      <div className="w-14 h-14 rounded-2xl bg-[#E8F5E9] text-[#0F4D2E] flex items-center justify-center mb-4">
        {icon || <Sprout className="w-7 h-7" />}
      </div>
      <h3 className="text-base font-semibold text-[#0F4D2E]">{title}</h3>
      <p className="text-sm text-[#5C6B61] max-w-md mt-1">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
