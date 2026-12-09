import React from "react";
import { Check, Clock, Package, Truck, XCircle } from "lucide-react";

const STEPS = [
  { key: "PLACED", label: "Order Placed", icon: Clock },
  { key: "PROCESSING", label: "Processing", icon: Package },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: Check },
];

function getStepIndex(status: string): number {
  if (status === "PLACED" || status === "ACCEPTED") return 0;
  if (status === "PROCESSING" || status === "READY_FOR_DISPATCH") return 1;
  if (status === "OUT_FOR_DELIVERY") return 2;
  if (status === "DELIVERED") return 3;
  return -1;
}

export function OrderStatusSteps({ status }: { status: string }) {
  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm font-medium">
        <XCircle className="w-5 h-5" />
        Order Cancelled
      </div>
    );
  }

  const currentIdx = getStepIndex(status);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {STEPS.map((step, idx) => {
        const Icon = step.icon;
        const done = idx <= currentIdx;
        const active = idx === currentIdx;
        return (
          <div
            key={step.key}
            className={`flex items-center gap-2.5 p-3 rounded-xl border transition-colors ${
              done
                ? "bg-[#E8F5E9] border-[#4CAF50]/40 text-[#0F4D2E]"
                : "bg-white border-[#E6E1D3] text-[#5C6B61]"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                done
                  ? "bg-[#0F4D2E] text-white"
                  : "bg-[#FFF8E6] text-[#5C6B61]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{step.label}</p>
              {active && (
                <p className="text-[10px] text-[#4CAF50] font-medium">Current</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
