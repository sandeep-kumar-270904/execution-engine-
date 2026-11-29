"use client";

import React, { useState } from "react";
import { Check, Home, Pencil, Plus, Shield, Trash2 } from "lucide-react";
import type { LifeAdminItem } from "@/domain/models";
import { Badge, Button, Card, EmptyState, StateBanner } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function LifeAdminPage() {
  const { state, actions } = useAnchor();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<LifeAdminItem["category"]>("bill");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("2026-12-10");
  const [amountLabel, setAmountLabel] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingId) {
      actions.updateLifeAdminItem(editingId, {
        category,
        title: title.trim(),
        dueDate,
        amountLabel: amountLabel.trim() || undefined,
        isManualEstimate: Boolean(amountLabel.trim()),
      });
      setEditingId(null);
    } else {
      actions.addLifeAdminItem({
        category,
        title: title.trim(),
        dueDate,
        amountLabel: amountLabel.trim() || undefined,
        isManualEstimate: Boolean(amountLabel.trim()),
        status: "upcoming",
      });
    }
    setTitle("");
    setAmountLabel("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Life Administration</h1>
            <Badge tone="neutral">Scoped Responsibility Tracker</Badge>
          </div>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Track upcoming bills, renewals, errands, and document expiries safely.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowAdd((s) => !s)}>
          <Plus className="h-4 w-4" /> Add Reminder
        </Button>
      </div>

      <StateBanner
        tone="neutral"
        title="Privacy Guardrail: No Bank Connections or Sensitive IDs"
        description="ANCHOR tracks due dates and manually entered estimates only. Never enter passwords, card numbers, bank credentials, or government ID numbers."
        action={<Shield className="h-4 w-4 text-[#456DE5]" />}
      />

      {showAdd && (
        <Card>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-4 items-end">
            <div>
              <label htmlFor="la-cat" className="block text-xs font-medium text-[#18283F] mb-1">Category</label>
              <select
                id="la-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as LifeAdminItem["category"])}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              >
                <option value="bill">Bill Reminder</option>
                <option value="purchase">Purchase</option>
                <option value="subscription">Subscription Renewal</option>
                <option value="document_expiry">Document Expiry</option>
                <option value="errand">Errand</option>
                <option value="appointment">Appointment</option>
                <option value="travel">Travel Prep</option>
              </select>
            </div>
            <div>
              <label htmlFor="la-title" className="block text-xs font-medium text-[#18283F] mb-1">Title *</label>
              <input
                id="la-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              />
            </div>
            <div>
              <label htmlFor="la-date" className="block text-xs font-medium text-[#18283F] mb-1">Due Date</label>
              <input
                id="la-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label htmlFor="la-amt" className="block text-xs font-medium text-[#18283F] mb-1">Estimate</label>
                <input
                  id="la-amt"
                  type="text"
                  value={amountLabel}
                  onChange={(e) => setAmountLabel(e.target.value)}
                  placeholder="Manual estimate..."
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                />
              </div>
              <Button type="submit" variant="primary" size="md" className="self-end">
                {editingId ? "Save" : "Add"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {state.lifeAdmin.length === 0 ? (
        <EmptyState
          icon={<Home className="h-5 w-5" />}
          title="No life administration items yet"
          description="Keep bills, document renewals, and practical errands tracked safely without exposing financial credentials."
          action={
            <Button variant="primary" size="sm" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" /> Add Reminder
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {state.lifeAdmin.map((item) => (
            <Card key={item.id} className={item.status === "done" ? "opacity-60" : ""}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => actions.toggleLifeAdminDone(item.id)}
                    aria-label={`Mark ${item.title} done`}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      item.status === "done"
                        ? "border-[#27877D] bg-[#27877D] text-white"
                        : "border-[#CBD5E1] bg-white hover:border-[#456DE5]"
                    }`}
                  >
                    {item.status === "done" && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div>
                    <div className="flex items-center gap-2">
                      <Home className="h-3.5 w-3.5 text-[#456DE5]" />
                      <Badge tone="neutral">{item.category.replace("_", " ")}</Badge>
                    </div>
                    <h2
                      className={`mt-1 text-sm font-semibold ${
                        item.status === "done" ? "line-through text-[#64748B]" : "text-[#18283F]"
                      }`}
                    >
                      {item.title}
                    </h2>
                    {item.amountLabel && (
                      <p className="text-xs text-[#5F6F84] mt-0.5">{item.amountLabel}</p>
                    )}
                    {item.notes && <p className="text-xs text-[#64748B] mt-0.5">{item.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-xs tabular-nums text-[#8F5A12]">{item.dueDate}</span>
                  <button
                    type="button"
                    aria-label={`Edit ${item.title}`}
                    onClick={() => {
                      setEditingId(item.id);
                      setCategory(item.category);
                      setTitle(item.title);
                      setDueDate(item.dueDate);
                      setAmountLabel(item.amountLabel ?? "");
                      setShowAdd(true);
                    }}
                    className="rounded-md p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => actions.deleteLifeAdminItem(item.id)}
                    className="rounded-md p-1.5 text-[#5F6F84] hover:bg-[#FBECEE] hover:text-[#9F3D45] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
