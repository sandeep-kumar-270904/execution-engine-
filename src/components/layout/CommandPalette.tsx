"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Bot, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

const NAV_COMMANDS = [
  { label: "Today — Daily Command Center", route: "/today", kind: "Screen" },
  { label: "Inbox — Capture & AI Triage", route: "/inbox", kind: "Screen" },
  { label: "My Tasks", route: "/tasks", kind: "Screen" },
  { label: "Calendar & Capacity", route: "/calendar", kind: "Screen" },
  { label: "Projects & Future-Me Checkpoints", route: "/projects", kind: "Screen" },
  { label: "Focus Session & Parking Lot", route: "/focus", kind: "Screen" },
  { label: "Open Loops & Commitments", route: "/open-loops", kind: "Screen" },
  { label: "Memory Vault", route: "/memory", kind: "Screen" },
  { label: "Opportunities Tracker", route: "/opportunities", kind: "Screen" },
  { label: "Goals & Routines", route: "/goals", kind: "Screen" },
  { label: "Learning & Skills", route: "/learning", kind: "Screen" },
  { label: "Life Admin & Bills", route: "/life-admin", kind: "Screen" },
  { label: "Insights & Reviews", route: "/reviews", kind: "Screen" },
  { label: "Insights Dashboard", route: "/insights", kind: "Screen" },
  { label: "Recovery & Adaptive Modes", route: "/recovery", kind: "Screen" },
  { label: "Integrations (Google & Providers)", route: "/settings/integrations", kind: "Settings" },
  { label: "Notifications & Channels", route: "/notifications", kind: "Settings" },
  { label: "Personal Rules & Automations", route: "/settings/personal-rules", kind: "Settings" },
  { label: "Settings & Privacy", route: "/settings", kind: "Settings" },
];

export function CommandPalette() {
  const router = useRouter();
  const { commandPaletteOpen, setCommandPaletteOpen, openGlobalAdd, setAssistantOpen, state } = useAnchor();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items: { id: string; label: string; sub?: string; kind: string; route: string }[] = [
      ...NAV_COMMANDS.map((n) => ({ id: `nav-${n.route}`, ...n })),
      ...state.tasks.map((t) => ({
        id: t.id,
        label: t.title,
        sub: t.dueDate ? `Due ${t.dueDate}` : t.plannedDate ? `Planned ${t.plannedDate}` : t.status,
        kind: "Task",
        route: `/tasks/${t.id}`,
      })),
      ...state.projects.map((p) => ({
        id: p.id,
        label: p.title,
        sub: p.status,
        kind: "Project",
        route: `/projects/${p.id}`,
      })),
      ...state.opportunities.map((o) => ({
        id: o.id,
        label: `${o.organization} — ${o.roleTitle}`,
        sub: `Deadline ${o.deadlineDate}`,
        kind: "Opportunity",
        route: `/opportunities/${o.id}`,
      })),
      ...state.openLoops.map((l) => ({
        id: l.id,
        label: l.title,
        sub: `${l.personOrOrg} · ${l.status}`,
        kind: "Open Loop",
        route: "/open-loops",
      })),
      ...state.memories.map((m) => ({
        id: m.id,
        label: m.title,
        sub: m.sourceLabel,
        kind: m.kind === "decision" ? "Decision" : "Memory",
        route: `/memory/${m.id}`,
      })),
      ...state.calendarBlocks.map((b) => ({
        id: b.id,
        label: b.title,
        sub: `${b.date} ${b.startTime}–${b.endTime}`,
        kind: "Calendar",
        route: "/calendar",
      })),
    ];

    if (!q) return items.slice(0, 12);
    return items
      .filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          i.kind.toLowerCase().includes(q) ||
          (i.sub && i.sub.toLowerCase().includes(q))
      )
      .slice(0, 14);
  }, [query, state]);

  if (!commandPaletteOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#18283F]/35 p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Global search and command palette"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] px-4 py-3">
          <Search className="h-4 w-4 text-[#5F6F84]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, projects, commitments, memory, or jump to a view..."
            className="flex-1 bg-transparent text-sm text-[#18283F] placeholder:text-[#8793A4] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-[#5F6F84] hover:bg-[#EEF2F7] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-[#EEF2F7]">
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#EEF2F7]">
            <button
              type="button"
              onClick={() => {
                setCommandPaletteOpen(false);
                openGlobalAdd("manual", "task");
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left hover:bg-[#EAF0FF]/60 cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#456DE5]" />
              <div>
                <p className="text-xs font-semibold text-[#18283F]">Add New Item</p>
                <p className="text-[11px] text-[#5F6F84]">Task, event, reminder, or capture</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setCommandPaletteOpen(false);
                setAssistantOpen(true);
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left hover:bg-[#EAF0FF]/60 cursor-pointer"
            >
              <Bot className="h-4 w-4 text-[#456DE5]" />
              <div>
                <p className="text-xs font-semibold text-[#18283F]">Ask ANCHOR</p>
                <p className="text-[11px] text-[#5F6F84]">Context Q&A, research, URL extract</p>
              </div>
            </button>
          </div>

          {results.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[#5F6F84]">No matching items found.</p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCommandPaletteOpen(false);
                  setQuery("");
                  router.push(item.route);
                }}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#F5F7FA] cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#18283F]">{item.label}</p>
                  {item.sub && <p className="truncate text-xs text-[#5F6F84]">{item.sub}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge tone="neutral">{item.kind}</Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-[#5F6F84]" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
