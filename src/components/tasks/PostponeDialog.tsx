"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { SLIP_REASON_OPTIONS } from "@/domain/adaptive-mode";
import type { SlipReason, Task } from "@/domain/models";
import { Button } from "@/components/ui/Primitives";

export function PostponeDialog({
  task,
  defaultNewDate,
  onClose,
  onConfirm,
}: {
  task: Task;
  defaultNewDate: string;
  onClose: () => void;
  onConfirm: (newDate: string, reason: SlipReason, note: string) => void;
}) {
  const [newDate, setNewDate] = useState(defaultNewDate);
  const [reason, setReason] = useState<SlipReason>("not_enough_time");
  const [note, setNote] = useState("");

  const activeOption = SLIP_REASON_OPTIONS.find((o) => o.value === reason);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18283F]/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="postpone-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 id="postpone-title" className="text-base font-semibold text-[#18283F]">
              Reschedule planned work session
            </h3>
            <p className="text-xs text-[#5F6F84] mt-0.5 truncate max-w-md">{task.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <p className="text-xs font-medium text-[#18283F] mb-1.5">What got in the way? (optional, neutral)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {SLIP_REASON_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setReason(opt.value)}
                  className={`rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                    reason === opt.value
                      ? "border-[#456DE5] bg-[#EAF0FF] font-medium text-[#18283F]"
                      : "border-[#E2E8F0] bg-white text-[#5F6F84] hover:bg-[#F5F7FA]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {activeOption && (
            <div className="rounded-xl border border-[#C8DFF4] bg-[#EAF2FA] px-3 py-2 text-xs text-[#18283F]">
              <strong>Suggested adjustment:</strong> {activeOption.suggestion}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-planned-date" className="block text-xs font-medium text-[#18283F] mb-1">
                New planned work date
              </label>
              <input
                id="new-planned-date"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#18283F]"
              />
              {task.dueDate && (
                <p className="mt-1 text-[11px] text-[#8F5A12]">
                  Hard deadline ({task.dueDate}) stays unchanged.
                </p>
              )}
            </div>
            <div>
              <label htmlFor="slip-note" className="block text-xs font-medium text-[#18283F] mb-1">
                Note for Future Me
              </label>
              <input
                id="slip-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional context..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#18283F]"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-[#E2E8F0] pt-3">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onConfirm(newDate, reason, note)}
          >
            Update Plan
          </Button>
        </div>
      </div>
    </div>
  );
}
