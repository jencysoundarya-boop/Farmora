"use client";

import React, { useEffect, useState } from "react";
import { Check, Loader2, ShieldBan, UserCheck } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  farmerProfile?: {
    farmName: string;
    district: string;
    verificationStatus: string;
  } | null;
  businessBuyerProfile?: {
    businessName: string;
  } | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = () => {
    setLoading(true);
    fetch("/api/admin/overview")
      .then((r) => (r.ok ? r.json() : { users: [] }))
      .then((d) => setUsers(d.users || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const updateUser = async (payload: Record<string, unknown>) => {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    loadUsers();
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0F4D2E]">
            Users & Farmer Verification
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6B61]">
            Approve pending farm onboarding requests and manage account access
          </p>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0F4D2E]" />
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E6E1D3] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FFF8E6] text-[#0F4D2E] text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Farm / Business</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EFE4]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0F4D2E]">{u.name}</p>
                      <p className="text-xs text-[#5C6B61]">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">{u.role}</td>
                    <td className="px-4 py-3 text-xs">
                      {u.farmerProfile ? (
                        <div>
                          <p className="font-semibold">
                            {u.farmerProfile.farmName}
                          </p>
                          <p className="text-[#5C6B61]">
                            KYC: {u.farmerProfile.verificationStatus}
                          </p>
                        </div>
                      ) : u.businessBuyerProfile ? (
                        u.businessBuyerProfile.businessName
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          u.status === "ACTIVE"
                            ? "success"
                            : u.status === "SUSPENDED"
                            ? "out_of_stock"
                            : "warning"
                        }
                      >
                        {u.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {u.role === "FARMER" &&
                        u.farmerProfile?.verificationStatus === "PENDING" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateUser({
                                userId: u.id,
                                verificationStatus: "APPROVED",
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0F4D2E] text-white text-xs font-medium cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve Farm
                          </button>
                        )}
                      {u.role !== "ADMIN" && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus =
                              u.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
                            if (
                              nextStatus === "SUSPENDED" &&
                              !window.confirm(
                                `Suspend ${u.name} (${u.email})? They will be blocked from signing in.`
                              )
                            ) {
                              return;
                            }
                            updateUser({
                              userId: u.id,
                              status: nextStatus,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E6E1D3] text-xs font-medium hover:bg-[#FFF8E6] cursor-pointer"
                        >
                          {u.status === "SUSPENDED" ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5 text-[#4CAF50]" />{" "}
                              Activate
                            </>
                          ) : (
                            <>
                              <ShieldBan className="w-3.5 h-3.5 text-red-600" />{" "}
                              Suspend
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
