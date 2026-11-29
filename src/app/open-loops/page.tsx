"use client";

import React, { useState } from "react";
import { Archive, Check, Pencil, Plus, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import type { OpenLoop } from "@/domain/models";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

const KIND_LABELS: Record<OpenLoop["kind"], string> = {
  promise_owed: "Promise Owed",
  reply_owed: "Reply Owed",
  follow_up: "Follow-Up",
  waiting_on: "Waiting On",
  occasion: "Occasion / Birthday",
};

export default function OpenLoopsPage() {
  const { state, actions } = useAnchor();
  const [filter, setFilter] = useState<"all" | OpenLoop["kind"]>("all");
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [kind, setKind] = useState<OpenLoop["kind"]>("waiting_on");
  const [title, setTitle] = useState("");
  const [personOrOrg, setPersonOrOrg] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [contextText, setContextText] = useState("");

  const visible = state.openLoops.filter((l) => filter === "all" || l.kind === filter);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setPersonOrOrg("");
    setExpectedDate("");
    setNextAction("");
    setContextText("");
    setShowAdd(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !personOrOrg.trim()) return;
    if (editingId) {
      actions.updateOpenLoop(editingId, {
        kind,
        title: title.trim(),
        personOrOrg: personOrOrg.trim(),
        expectedDate: expectedDate || undefined,
        nextAction: nextAction.trim() || "Send polite follow-up check-in",
        context: contextText.trim() || "User-entered commitment",
      });
    } else {
      actions.addOpenLoop({
        kind,
        title: title.trim(),
        personOrOrg: personOrOrg.trim(),
        context: contextText.trim() || "User-entered commitment",
        expectedDate: expectedDate || undefined,
        nextAction: nextAction.trim() || "Send polite follow-up check-in",
        status: "open",
      });
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Open Loops &amp; Commitments</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Track replies owed, promises made, follow-ups, and people you are waiting on — manually entered, zero message scraping.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            if (showAdd) resetForm();
            else setShowAdd(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Open Loop
        </Button>
      </div>

      {showAdd && (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-3">
            <h2 className="text-sm font-semibold text-[#18283F]">
              {editingId ? "Edit Open Loop" : "Add Open Loop"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                aria-label="Open loop kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as OpenLoop["kind"])}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              >
                {Object.entries(KIND_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                aria-label="Person or organization"
                value={personOrOrg}
                onChange={(e) => setPersonOrOrg(e.target.value)}
                placeholder="Person or organization..."
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
              <input
                type="date"
                aria-label="Expected follow-up date"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              />
            </div>
            <input
              type="text"
              aria-label="Commitment or waiting-on description"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What is the commitment or waiting-on item?"
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                aria-label="Optional context"
                value={contextText}
                onChange={(e) => setContextText(e.target.value)}
                placeholder="Context (optional)..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
              <input
                type="text"
                aria-label="Next follow-up action"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="Next follow-up action..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                {editingId ? "Save Changes" : "Save Open Loop"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
            filter === "all"
              ? "bg-[#18283F] text-white"
              : "bg-white border border-[#E2E8F0] text-[#5F6F84] hover:text-[#18283F]"
          }`}
        >
          All ({state.openLoops.length})
        </button>
        {(Object.keys(KIND_LABELS) as OpenLoop["kind"][]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              filter === k
                ? "bg-[#18283F] text-white"
                : "bg-white border border-[#E2E8F0] text-[#5F6F84] hover:text-[#18283F]"
            }`}
          >
            {KIND_LABELS[k]}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<RefreshCw className="h-5 w-5" />}
          title="No open loops in this category"
          description="Record a follow-up or waiting-on item whenever you hand off work or owe someone a reply."
          action={
            <Button size="sm" variant="primary" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" /> Add Open Loop
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visible.map((loop) => (
            <Card key={loop.id} className={loop.status === "resolved" || loop.status === "archived" ? "opacity-65" : ""}>
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={loop.kind === "waiting_on" ? "warm" : "accent"}>
                      {KIND_LABELS[loop.kind]}
                    </Badge>
                    <Badge tone={loop.status === "resolved" ? "success" : "neutral"}>
                      {loop.status}
                    </Badge>
                  </div>
                  <h2 className="text-base font-semibold text-[#18283F] pt-1">{loop.title}</h2>
                  <p className="text-xs font-medium text-[#3659C5]">{loop.personOrOrg}</p>
                </div>
                {loop.expectedDate && (
                  <span className="font-mono text-xs tabular-nums text-[#64748B] shrink-0">
                    {loop.expectedDate}
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs text-[#5F6F84]">{loop.context}</p>
              <p className="mt-2 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] px-2.5 py-1.5 text-xs text-[#18283F]">
                <strong>Next action:</strong> {loop.nextAction}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {loop.status !== "nudged" && loop.status !== "resolved" && loop.status !== "archived" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => actions.updateOpenLoopStatus(loop.id, "nudged")}
                  >
                    Mark Nudged
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={loop.status === "resolved" ? "secondary" : "primary"}
                  onClick={() =>
                    actions.updateOpenLoopStatus(
                      loop.id,
                      loop.status === "resolved" ? "open" : "resolved"
                    )
                  }
                >
                  <Check className="h-3.5 w-3.5" />
                  {loop.status === "resolved" ? "Reopen" : "Resolve"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditingId(loop.id);
                    setKind(loop.kind);
                    setTitle(loop.title);
                    setPersonOrOrg(loop.personOrOrg);
                    setExpectedDate(loop.expectedDate ?? "");
                    setNextAction(loop.nextAction);
                    setContextText(loop.context);
                    setShowAdd(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                {loop.status === "archived" ? (
                  <Button size="sm" variant="ghost" onClick={() => actions.updateOpenLoopStatus(loop.id, "open")}>
                    <RotateCcw className="h-3.5 w-3.5" /> Restore
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Archive ${loop.title}`}
                    onClick={() => actions.updateOpenLoopStatus(loop.id, "archived")}
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Delete ${loop.title}`}
                  onClick={() => actions.deleteOpenLoop(loop.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#9F3D45]" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
