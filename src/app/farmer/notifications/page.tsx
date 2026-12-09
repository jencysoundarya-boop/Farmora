"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatShortDate } from "@/lib/format";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

export default function FarmerNotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = () => {
    setLoading(true);
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => setNotifications(d.notifications || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    loadNotifications();
  };

  return (
    <FarmerShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E8EDE8]">
          <div>
            <h1 className="text-2xl font-bold text-[#183B2B]">
              Notification Center
            </h1>
            <p className="text-xs sm:text-sm text-[#718078] mt-1">
              Order updates, buyer offers, low-stock alerts, and harvest
              reminders
            </p>
          </div>
          {notifications.some((n) => !n.isRead) && (
            <Button variant="secondary" size="sm" onClick={markAllRead}>
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </Button>
          )}
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#104D32]" />
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-7 h-7" />}
            title="All caught up"
            description="No notifications yet."
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  n.isRead
                    ? "bg-white border-[#E8EDE8]"
                    : "bg-[#EAF5EC]/60 border-[#4CAF50]/40"
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-[#183B2B]">{n.title}</p>
                  <p className="text-xs text-[#718078] mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-[#718078] mt-1">
                    {formatShortDate(n.createdAt)}
                  </p>
                </div>
                {n.link && (
                  <Link
                    href={n.link}
                    className="text-xs font-semibold text-[#104D32] hover:underline"
                  >
                    Open →
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </FarmerShell>
  );
}
