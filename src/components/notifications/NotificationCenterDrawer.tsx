"use client";

import React from "react";
import Link from "next/link";
import { Bell, Check, Clock, Settings, X } from "lucide-react";
import { useAnchor } from "@/services/state/AnchorProvider";
import { Badge, Button, EmptyState } from "@/components/ui/Primitives";

export function NotificationCenterDrawer() {
  const {
    state,
    actions,
    notificationsDrawerOpen,
    setNotificationsDrawerOpen,
  } = useAnchor();

  if (!notificationsDrawerOpen) return null;

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#18283F]/30"
      role="dialog"
      aria-modal="true"
      aria-labelledby="anchor-notif-drawer-title"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF0FF] text-[#456DE5]">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h2 id="anchor-notif-drawer-title" className="text-sm font-semibold text-[#18283F]">
                Notifications ({unreadCount} unread)
              </h2>
              <p className="text-[11px] text-[#5F6F84]">Quiet hours: {state.profile.quietHoursStart}–{state.profile.quietHoursEnd}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNotificationsDrawerOpen(false)}
            aria-label="Close notification center"
            className="rounded-lg p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {state.notifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="All clear"
              description="Scheduled task reminders and workflow dispatches will appear here."
            />
          ) : (
            state.notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-3.5 space-y-2 ${
                  n.read ? "border-[#E2E8F0] bg-white" : "border-[#CBD9FC] bg-[#EAF0FF]/45"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#18283F]">{n.title}</p>
                    <p className="text-xs text-[#5F6F84] mt-0.5">{n.body}</p>
                  </div>
                  {!n.read && <Badge tone="accent">New</Badge>}
                </div>
                <p className="text-[11px] text-[#64748B]">{n.reason}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {!n.read && (
                    <Button size="sm" variant="secondary" onClick={() => actions.markNotificationRead(n.id)}>
                      <Check className="h-3.5 w-3.5" /> Mark Read
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => actions.snoozeNotification(n.id)}>
                    <Clock className="h-3.5 w-3.5" /> Snooze
                  </Button>
                  {n.linkedRoute && (
                    <Link
                      href={n.linkedRoute}
                      onClick={() => setNotificationsDrawerOpen(false)}
                      className="text-xs font-medium text-[#456DE5] hover:underline ml-auto"
                    >
                      Open
                    </Link>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-[#E2E8F0] bg-[#F5F7FA] px-4 py-3 flex items-center justify-between">
          <Link
            href="/notifications"
            onClick={() => setNotificationsDrawerOpen(false)}
            className="text-xs font-medium text-[#456DE5] hover:underline"
          >
            View delivery history & custom reminders
          </Link>
          <Link
            href="/settings/notifications"
            onClick={() => setNotificationsDrawerOpen(false)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5F6F84] hover:text-[#18283F]"
          >
            <Settings className="h-3.5 w-3.5" /> Channels
          </Link>
        </div>
      </div>
    </div>
  );
}
