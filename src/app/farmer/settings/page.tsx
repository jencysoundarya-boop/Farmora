"use client";

import React from "react";
import { ShieldCheck, Sprout } from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/components/providers/AuthProvider";

export default function FarmerSettingsPage() {
  const { user } = useAuth();

  return (
    <FarmerShell>
      <div className="space-y-6 max-w-3xl">
        <div className="pb-5 border-b border-[#E8EDE8]">
          <h1 className="text-2xl font-bold text-[#183B2B]">
            Farm Account & Settings
          </h1>
          <p className="text-xs sm:text-sm text-[#718078] mt-1">
            Manage your farm profile, verification status, and language
            preferences
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8EDE8] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EAF5EC] text-[#104D32] flex items-center justify-center">
                <Sprout className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-[#183B2B]">
                  {user?.farmerProfile?.farmName || user?.name || "Farmer"}
                </h2>
                <p className="text-xs text-[#718078]">{user?.email}</p>
              </div>
            </div>
            <Badge variant="success">
              {user?.farmerProfile?.verificationStatus || "ACTIVE"}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E8EDE8] text-xs">
            <div>
              <span className="text-[#718078] block">Location</span>
              <strong className="text-[#183B2B]">
                {user?.farmerProfile?.location || "—"},{" "}
                {user?.farmerProfile?.district || "—"}
              </strong>
            </div>
            <div>
              <span className="text-[#718078] block">Interface Language</span>
              <div className="mt-1">
                <LanguageSwitcher variant="light" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#F7FAF6] rounded-2xl border border-[#E8EDE8] p-5 flex items-center gap-3 text-xs text-[#183B2B]">
          <ShieldCheck className="w-5 h-5 text-[#267849] shrink-0" />
          <span>
            Role-based access control is enforced server-side. Only verified
            farmers can publish active marketplace listings.
          </span>
        </div>
      </div>
    </FarmerShell>
  );
}
