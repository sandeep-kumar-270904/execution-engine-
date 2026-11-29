"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  CheckSquare,
  Compass,
  FolderKanban,
  Home,
  Inbox,
  LifeBuoy,
  LogIn,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sliders,
  Sparkles,
  Sun,
  Target,
  UserCheck,
  WifiOff,
  X,
} from "lucide-react";
import { ADAPTIVE_MODE_META } from "@/domain/adaptive-mode";
import type { AdaptiveMode } from "@/domain/models";
import { useAnchor } from "@/services/state/AnchorProvider";
import { AnchorLogo } from "@/components/ui/AnchorLogo";
import { Badge, Button, Card, LoadingSkeleton, StateBanner } from "@/components/ui/Primitives";
import { QuickCaptureModal } from "./QuickCaptureModal";
import { CommandPalette } from "./CommandPalette";
import { AssistantPanel } from "@/components/assistant/AssistantPanel";
import { NotificationCenterDrawer } from "@/components/notifications/NotificationCenterDrawer";

const NAV_GROUPS = [
  {
    title: "Primary",
    items: [
      { href: "/today", label: "Today", icon: Sun },
      { href: "/inbox", label: "Inbox", icon: Inbox },
      { href: "/tasks", label: "My Tasks", icon: CheckSquare },
      { href: "/calendar", label: "Calendar", icon: Calendar },
    ],
  },
  {
    title: "Workspace",
    items: [
      { href: "/projects", label: "Projects", icon: FolderKanban },
      { href: "/focus", label: "Focus", icon: Sparkles },
      { href: "/open-loops", label: "Open Loops", icon: RefreshCw },
      { href: "/life-admin", label: "Life Admin", icon: Home },
    ],
  },
  {
    title: "Personal",
    items: [
      { href: "/memory", label: "Memory", icon: BookOpen },
      { href: "/opportunities", label: "Opportunities", icon: Briefcase },
      { href: "/goals", label: "Goals & Learning", icon: Target },
    ],
  },
  {
    title: "Review",
    items: [
      { href: "/reviews", label: "Insights & Reviews", icon: Compass },
      { href: "/recovery", label: "Recovery", icon: LifeBuoy },
      { href: "/rules", label: "Personal Rules", icon: Sliders },
    ],
  },
];

const MOBILE_TABS = [
  { href: "/today", label: "Today", icon: Sun },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/tasks", label: "Plan", icon: CheckSquare },
  { href: "/focus", label: "Focus", icon: Sparkles },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    actions,
    authSession,
    isSessionChecking,
    isWorkspaceLoading,
    workspaceError,
    isOnline,
    refreshFromBackend,
    openGlobalAdd,
    setCommandPaletteOpen,
    setAssistantOpen,
    setNotificationsDrawerOpen,
    googleStatus,
    toast,
    dismissToast,
  } = useAnchor();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const unreadNotifs = state.notifications.filter((n) => !n.read).length;
  const pendingInbox = state.inbox.filter(
    (c) => c.triageStatus === "unprocessed" || c.triageStatus === "draft_ready"
  ).length;
  const activeMode = state.profile.adaptiveMode;
  const modeInfo = ADAPTIVE_MODE_META[activeMode];

  const isPublicAuthRoute = pathname === "/auth" || pathname.startsWith("/auth/");

  const isActive = (href: string) => {
    if (href === "/today" && (pathname === "/" || pathname === "/today")) return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderAuthGate = () => (
    <div className="mx-auto max-w-lg py-10">
      <Card className="p-6 sm:p-8 space-y-5">
        <AnchorLogo />
        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-semibold text-[#18283F] tracking-tight">
            Clarity across your commitments, without noise
          </h1>
          <p className="text-sm text-[#5F6F84] leading-relaxed">
            Sign in or create an account to open your real backend-backed ANCHOR workspace.
            Manual capture, tasks, projects, calendar, and durable reminders all work without AI or Google keys.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/auth">
            <Button variant="primary">
              <LogIn className="h-4 w-4" /> Sign In / Create Account
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#18283F] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`hidden md:flex md:flex-col md:fixed md:inset-y-0 border-r border-[#E2E8F0] bg-white z-30 transition-[width] duration-150 ${
          sidebarCollapsed ? "md:w-[72px]" : "md:w-[244px]"
        }`}
      >
        <div
          className={`flex items-center justify-between border-b border-[#E2E8F0] h-16 px-4 ${
            sidebarCollapsed ? "justify-center px-2" : ""
          }`}
        >
          <Link href="/today" className="focus-visible:outline-none">
            <AnchorLogo compact={sidebarCollapsed} />
          </Link>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse navigation sidebar"
              className="rounded-lg p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="p-3">
          {sidebarCollapsed ? (
            <div className="flex flex-col gap-2 items-center">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Expand navigation sidebar"
                className="rounded-lg p-2 text-[#5F6F84] hover:bg-[#EEF2F7] cursor-pointer"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => openGlobalAdd("manual", "task")}
                aria-label="Add or capture new item"
                className="w-10 h-10 p-0"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button
              variant="primary"
              className="w-full justify-center font-medium"
              onClick={() => openGlobalAdd("manual", "task")}
            >
              <Plus className="h-4 w-4" />
              Add / Capture
            </Button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!sidebarCollapsed && (
                <p className="px-2.5 mb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#64748B]">
                  {group.title}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors ${
                        active
                          ? "bg-[#EAF0FF] text-[#3659C5] font-semibold"
                          : "text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] font-medium"
                      } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!sidebarCollapsed && item.href === "/inbox" && pendingInbox > 0 && (
                        <span className="rounded-full bg-[#456DE5] px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">
                          {pendingInbox}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Utility Area */}
        <div className="border-t border-[#E2E8F0] p-3 space-y-1 bg-[#F5F7FA]/60">
          <Link
            href="/settings/integrations"
            title="Integrations"
            className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
              isActive("/settings/integrations")
                ? "bg-[#EAF0FF] text-[#3659C5]"
                : "text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F]"
            }`}
          >
            <span className="flex items-center gap-2">
              <Plug className="h-3.5 w-3.5 shrink-0" />
              {!sidebarCollapsed && <span>Integrations</span>}
            </span>
            {!sidebarCollapsed && (
              <span
                className={`h-2 w-2 rounded-full ${
                  googleStatus?.status === "connected" || googleStatus?.status === "connected_test_mode"
                    ? "bg-[#27877D]"
                    : "bg-[#CBD5E1]"
                }`}
              />
            )}
          </Link>

          <Link
            href="/notifications"
            title="Notifications"
            className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
              isActive("/notifications")
                ? "bg-[#EAF0FF] text-[#3659C5]"
                : "text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F]"
            }`}
          >
            <span className="flex items-center gap-2">
              <Bell className="h-3.5 w-3.5 shrink-0" />
              {!sidebarCollapsed && <span>Notifications</span>}
            </span>
            {!sidebarCollapsed && unreadNotifs > 0 && (
              <Badge tone="accent">{unreadNotifs}</Badge>
            )}
          </Link>

          <Link
            href="/settings"
            title="Settings"
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
              pathname === "/settings"
                ? "bg-[#EAF0FF] text-[#3659C5]"
                : "text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F]"
            }`}
          >
            <Settings className="h-3.5 w-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Settings</span>}
          </Link>

          <Link
            href="/auth"
            className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18283F] hover:bg-[#EEF2F7] mt-1"
          >
            {authSession ? (
              <UserCheck className="h-3.5 w-3.5 text-[#27877D] shrink-0" />
            ) : (
              <LogIn className="h-3.5 w-3.5 text-[#456DE5] shrink-0" />
            )}
            {!sidebarCollapsed && (
              <span className="truncate">
                {authSession ? authSession.displayName : "Sign In"}
              </span>
            )}
          </Link>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-150 ${
          sidebarCollapsed ? "md:pl-[72px]" : "md:pl-[244px]"
        }`}
      >
        <header className="sticky top-0 z-20 h-16 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link href="/today" className="md:hidden shrink-0">
                <AnchorLogo compact />
              </Link>
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-1.5 text-xs text-[#5F6F84] hover:border-[#CBD5E1] hover:text-[#18283F] cursor-pointer min-h-[36px]"
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Search workspace...</span>
                <span className="sm:hidden">Search</span>
                <kbd className="hidden sm:inline rounded border border-[#CBD5E1] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5F6F84]">
                  Ctrl+K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18283F] hover:bg-[#EEF2F7] cursor-pointer min-h-[36px]"
              >
                <Bot className="h-3.5 w-3.5 text-[#456DE5]" />
                <span className="hidden sm:inline">Ask ANCHOR</span>
              </button>

              {authSession && (
                <div className="hidden sm:flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-1">
                  <span className="text-[11px] font-medium text-[#5F6F84]">Mode:</span>
                  <select
                    aria-label="Switch Adaptive Mode"
                    value={activeMode}
                    onChange={(e) => actions.setAdaptiveMode(e.target.value as AdaptiveMode)}
                    className="bg-transparent text-xs font-semibold text-[#18283F] focus:outline-none cursor-pointer"
                  >
                    {Object.entries(ADAPTIVE_MODE_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={() => setNotificationsDrawerOpen(true)}
                aria-label="Open notifications"
                className="relative inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#18283F] hover:bg-[#EEF2F7] cursor-pointer min-h-[36px] min-w-[36px]"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#456DE5] px-1 text-[10px] font-semibold text-white tabular-nums">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              <Button
                variant="primary"
                size="sm"
                className="md:hidden"
                onClick={() => openGlobalAdd("quick", "task")}
                aria-label="Add or capture"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-5 pb-28 sm:px-6 sm:py-6 md:pb-10">
          {!isOnline && (
            <div className="mb-4">
              <StateBanner
                tone="warm"
                title="You are offline"
                description="Live backend synchronization is paused until connectivity returns. Displayed data may be stale."
                action={<WifiOff className="h-4 w-4 text-[#8F5A12]" />}
              />
            </div>
          )}

          {authSession && activeMode !== "normal" && (
            <div className="mb-4">
              <StateBanner
                tone="info"
                title={`${modeInfo.label} Mode active — ${modeInfo.headline}`}
                description={modeInfo.description}
                action={
                  <div className="flex gap-2">
                    {activeMode === "recovery" && (
                      <Link href="/recovery">
                        <Button size="sm" variant="primary">Open Recovery</Button>
                      </Link>
                    )}
                    <Button size="sm" variant="secondary" onClick={() => actions.setAdaptiveMode("normal")}>
                      Return to Normal
                    </Button>
                  </div>
                }
              />
            </div>
          )}

          {workspaceError && (
            <div className="mb-4">
              <StateBanner
                tone="danger"
                title="Workspace sync error"
                description={workspaceError}
                action={
                  <Button size="sm" variant="secondary" onClick={() => void refreshFromBackend()}>
                    Retry
                  </Button>
                }
              />
            </div>
          )}

          {isSessionChecking && !isPublicAuthRoute ? (
            <LoadingSkeleton rows={5} />
          ) : !authSession && !isPublicAuthRoute ? (
            renderAuthGate()
          ) : isWorkspaceLoading && !isPublicAuthRoute && state.tasks.length === 0 && state.inbox.length === 0 ? (
            <LoadingSkeleton rows={5} />
          ) : (
            children
          )}
        </main>
      </div>

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 md:bottom-5 md:right-5 z-50 max-w-sm rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-lg flex items-start gap-3"
        >
          <span
            className={`mt-1 h-2 w-2 rounded-full shrink-0 ${
              toast.tone === "error"
                ? "bg-[#B85C63]"
                : toast.tone === "warning"
                ? "bg-[#A66C19]"
                : toast.tone === "success"
                ? "bg-[#27877D]"
                : "bg-[#456DE5]"
            }`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#18283F]">{toast.title}</p>
            {toast.detail && <p className="text-xs text-[#5F6F84] mt-0.5">{toast.detail}</p>}
          </div>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss message"
            className="text-[#5F6F84] hover:text-[#18283F] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {MOBILE_TABS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium min-h-[44px] ${
                  active ? "text-[#456DE5]" : "text-[#5F6F84]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium text-[#5F6F84] min-h-[44px] cursor-pointer"
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMoreOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-[#18283F]/35 flex items-end" role="dialog" aria-modal="true" aria-label="More workspace navigation">
          <div className="w-full max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <AnchorLogo />
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 text-[#5F6F84] hover:bg-[#EEF2F7] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { href: "/calendar", label: "Calendar", icon: Calendar },
                { href: "/projects", label: "Projects", icon: FolderKanban },
                { href: "/open-loops", label: "Open Loops", icon: RefreshCw },
                { href: "/memory", label: "Memory", icon: BookOpen },
                { href: "/opportunities", label: "Opportunities", icon: Briefcase },
                { href: "/goals", label: "Goals", icon: Target },
                { href: "/learning", label: "Learning", icon: BookOpen },
                { href: "/life-admin", label: "Life Admin", icon: Home },
                { href: "/reviews", label: "Reviews", icon: Compass },
                { href: "/insights", label: "Insights", icon: Compass },
                { href: "/recovery", label: "Recovery", icon: LifeBuoy },
                { href: "/rules", label: "Rules", icon: Sliders },
                { href: "/settings/integrations", label: "Integrations", icon: Plug },
                { href: "/notifications", label: "Notifications", icon: Bell },
                { href: "/settings", label: "Settings", icon: Settings },
                { href: "/auth", label: authSession ? authSession.displayName : "Sign In", icon: UserCheck },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMoreOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-3 text-sm font-medium text-[#18283F]"
                  >
                    <Icon className="h-4 w-4 text-[#456DE5] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <QuickCaptureModal />
      <CommandPalette />
      <AssistantPanel />
      <NotificationCenterDrawer />
    </div>
  );
}
