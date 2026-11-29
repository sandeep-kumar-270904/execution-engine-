"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Archive, Check, Link2, Paperclip, Sparkles, Trash2 } from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api/client";
import type { ExtractedCandidate, InboxCapture, ItemType } from "@/domain/models";
import { Badge, Button, Card, EmptyState, SectionHeader, StateBanner } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function InboxPage() {
  const {
    state,
    actions,
    providerReadiness,
    refreshFromBackend,
    setAssistantOpen,
    showToast,
  } = useAnchor();

  const [rawInput, setRawInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<"active" | "unprocessed" | "triaged" | "all">("active");
  const [editedMap, setEditedMap] = useState<Record<string, ExtractedCandidate[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [multimodalDraft, setMultimodalDraft] = useState<{
    fileName: string;
    mode: string;
    summary: string;
    suggestedTasks: { title: string; estimatedMinutes: number; priority: "low" | "medium" | "high" | "critical" }[];
  } | null>(null);

  const geminiReady = Boolean(providerReadiness?.gemini);

  const visibleCaptures = state.inbox.filter((c) => {
    if (statusFilter === "active") return c.triageStatus === "unprocessed" || c.triageStatus === "draft_ready";
    if (statusFilter === "unprocessed") return c.triageStatus === "unprocessed";
    if (statusFilter === "triaged") return c.triageStatus === "triaged";
    return true;
  });

  const handleCaptureSubmit = async (e: React.FormEvent, autoOrganize: boolean) => {
    e.preventDefault();
    if (!rawInput.trim()) return;
    const text = rawInput.trim();
    setSubmitting(true);
    try {
      if (!autoOrganize) {
        actions.captureThought(text);
      } else {
        const saved = await apiClient.post<InboxCapture>("/api/inbox", {
          rawText: text,
          sourceType: "text",
        });
        await apiClient
          .post("/api/ai/organize", {
            rawText: text,
            referenceDate: state.todayDate,
            captureId: saved.id,
          })
          .catch(() => undefined);
        await refreshFromBackend();
        showToast(
          "info",
          geminiReady ? "Gemini drafts prepared" : "Saved to Inbox with deterministic drafts",
          "Review and confirm items below."
        );
      }
      setRawInput("");
    } catch (err) {
      showToast("error", "Capture failed", err instanceof ApiClientError ? err.message : "Could not save capture.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError(null);
    setFileBusy(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || "");
          resolve(result.includes(",") ? result.split(",")[1] : result);
        };
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(file);
      });
      const res = await apiClient.post<{
        mode: string;
        fileName: string;
        draft: {
          summary: string;
          suggestedTasks: { title: string; estimatedMinutes: number; priority: "low" | "medium" | "high" | "critical" }[];
        };
      }>("/api/ai/multimodal", {
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        base64Data,
      });
      setMultimodalDraft({
        fileName: res.fileName,
        mode: res.mode,
        summary: res.draft.summary,
        suggestedTasks: res.draft.suggestedTasks,
      });
    } catch (err) {
      setFileError(err instanceof ApiClientError ? err.message : "File capture failed.");
    } finally {
      setFileBusy(false);
      e.target.value = "";
    }
  };

  const handleDeleteCapture = async (id: string) => {
    try {
      await apiClient.delete(`/api/inbox/${id}`);
      await refreshFromBackend();
      showToast("info", "Capture deleted");
    } catch (err) {
      showToast("error", "Delete failed", err instanceof ApiClientError ? err.message : "Could not delete capture.");
    }
  };

  const getCandidates = (captureId: string, fallback: ExtractedCandidate[]) =>
    editedMap[captureId] ?? fallback;

  const updateCandidate = (
    captureId: string,
    fallback: ExtractedCandidate[],
    candId: string,
    patch: Partial<ExtractedCandidate>
  ) => {
    const base = getCandidates(captureId, fallback);
    setEditedMap((prev) => ({
      ...prev,
      [captureId]: base.map((c) => (c.id === candId ? { ...c, ...patch } : c)),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Brain Inbox</h1>
            <Badge tone={geminiReady ? "accent" : "neutral"}>
              {geminiReady ? "Gemini Ready" : "Fallback Mode (No AI Key)"}
            </Badge>
          </div>
          <p className="text-sm text-[#5F6F84] mt-1">
            Thoughts save directly to your Inbox first. Structured drafts always await your explicit confirmation.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white p-1">
          {(["active", "unprocessed", "triaged", "all"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                statusFilter === tab ? "bg-[#18283F] text-white" : "text-[#5F6F84] hover:bg-[#EEF2F7]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Capture Panel */}
      <Card>
        <form onSubmit={(e) => void handleCaptureSubmit(e, false)} className="space-y-3">
          <label htmlFor="inbox-brain-dump" className="block text-sm font-semibold text-[#18283F]">
            What&apos;s on your mind?
          </label>
          <textarea
            id="inbox-brain-dump"
            rows={3}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="Write a task, thought, commitment, deadline, or idea without organizing it first..."
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#F5F7FA] px-3.5 py-2.5 text-sm text-[#18283F] placeholder:text-[#8793A4] focus:border-[#456DE5] focus:bg-white focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#18283F] hover:bg-[#EEF2F7] cursor-pointer min-h-[34px]">
                <Paperclip className="h-3.5 w-3.5 text-[#5F6F84]" />
                {fileBusy ? "Processing file..." : "Attach Image / PDF / Audio"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf,audio/mpeg,audio/wav,audio/webm"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
              <Button type="button" variant="ghost" size="sm" onClick={() => setAssistantOpen(true)}>
                <Link2 className="h-3.5 w-3.5" /> Extract URL
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" variant="secondary" size="sm" disabled={submitting || !rawInput.trim()}>
                Save to Inbox
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={submitting || !rawInput.trim()}
                onClick={(e) => void handleCaptureSubmit(e, true)}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {geminiReady ? "Save & Organize with Gemini" : "Save & Structure Drafts"}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {fileError && <StateBanner tone="danger" title="Attachment error" description={fileError} />}

      {multimodalDraft && (
        <Card className="border-[#CBD9FC] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#3659C5]">
                Attachment Draft — {multimodalDraft.fileName}
              </p>
              <p className="text-sm text-[#18283F] mt-1">{multimodalDraft.summary}</p>
            </div>
            <Badge tone={multimodalDraft.mode === "provider" ? "accent" : "neutral"}>
              {multimodalDraft.mode === "provider" ? "Gemini Multimodal" : "Metadata Fallback"}
            </Badge>
          </div>
          <div className="space-y-2">
            {multimodalDraft.suggestedTasks.map((t, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] p-2.5">
                <span className="text-sm text-[#18283F]">{t.title}</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      actions.addTask({
                        title: t.title,
                        itemType: "task",
                        status: "planned",
                        priority: t.priority,
                        estimatedMinutes: t.estimatedMinutes,
                        energy: "medium",
                        lifeAreaId: state.lifeAreas[0]?.id || "area-personal",
                        tags: ["attachment"],
                        reminderOffsets: [],
                        subtasks: [],
                        dependsOnIds: [],
                        provenance: { title: "extracted" },
                      });
                      setMultimodalDraft(null);
                    }}
                  >
                    <Check className="h-3.5 w-3.5" /> Add Task
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setMultimodalDraft(null)}>
                    Dismiss
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Capture List */}
      <section className="space-y-4">
        <SectionHeader
          title={`Captures (${visibleCaptures.length})`}
          subtitle={
            geminiReady
              ? "Edit, skip, or confirm proposed records before saving."
              : "Saved to Inbox. Gemini API key is not configured — deterministic structuring remains available offline."
          }
        />

        {visibleCaptures.length === 0 ? (
          <EmptyState
            title="Inbox is clear"
            description="Unload a thought above whenever you want to capture without organizing first."
          />
        ) : (
          visibleCaptures.map((cap) => {
            const candidates = getCandidates(cap.id, cap.candidates);
            return (
              <Card key={cap.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={cap.triageStatus === "triaged" ? "success" : "neutral"}>
                        {cap.triageStatus.replace("_", " ")}
                      </Badge>
                      <Badge tone="neutral">{cap.sourceType}</Badge>
                      {cap.attachmentLabel && <Badge tone="accent">{cap.attachmentLabel}</Badge>}
                      <span className="font-mono text-[11px] text-[#5F6F84] tabular-nums">
                        {cap.createdAt.slice(0, 16).replace("T", " ")}
                      </span>
                    </div>
                    <p className="rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] p-3 text-sm text-[#18283F]">
                      {cap.rawText}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {cap.triageStatus === "unprocessed" && (
                      <Button variant="primary" size="sm" onClick={() => actions.runMockAIParse(cap.id)}>
                        <Sparkles className="h-3.5 w-3.5" />
                        {geminiReady ? "Organize" : "Structure Drafts"}
                      </Button>
                    )}
                    {cap.triageStatus !== "triaged" && (
                      <Button variant="ghost" size="sm" onClick={() => actions.archiveInboxCapture(cap.id)}>
                        <Archive className="h-3.5 w-3.5" /> Archive
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Delete capture permanently"
                      onClick={() => void handleDeleteCapture(cap.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#9F3D45]" />
                    </Button>
                  </div>
                </div>

                {candidates.length > 0 && cap.triageStatus !== "triaged" && (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#3659C5]">
                        Proposed Items ({candidates.length}) — Edit or Skip Before Confirming
                      </p>
                      <Badge tone="accent">Requires Confirmation</Badge>
                    </div>

                    <div className="space-y-2.5">
                      {candidates.map((cand) => (
                        <div
                          key={cand.id}
                          className={`rounded-xl border p-3 ${
                            cand.selected
                              ? "border-[#CBD9FC] bg-[#EAF0FF]/35"
                              : "border-[#E2E8F0] bg-[#F5F7FA] opacity-70"
                          }`}
                        >
                          <div className="flex flex-wrap items-start gap-3">
                            <input
                              type="checkbox"
                              checked={cand.selected}
                              onChange={(e) =>
                                updateCandidate(cap.id, cap.candidates, cand.id, { selected: e.target.checked })
                              }
                              aria-label={`Include ${cand.title}`}
                              className="mt-1 h-4 w-4 accent-[#456DE5] cursor-pointer"
                            />
                            <div className="flex-1 min-w-[220px] space-y-2">
                              <input
                                type="text"
                                value={cand.title}
                                onChange={(e) =>
                                  updateCandidate(cap.id, cap.candidates, cand.id, { title: e.target.value })
                                }
                                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm font-medium text-[#18283F]"
                              />

                              {cand.possibleDuplicateOf && (
                                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#EBD29D] bg-[#FFF4DE] px-2.5 py-1.5 text-xs text-[#8F5A12]">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    Possible duplicate ({cand.possibleDuplicateOf.similarity}% match):{" "}
                                    <strong>{cand.possibleDuplicateOf.title}</strong>
                                  </span>
                                  <Link href={`/tasks/${cand.possibleDuplicateOf.id}`} className="underline font-medium">
                                    Inspect
                                  </Link>
                                </div>
                              )}

                              <div className="grid gap-2 sm:grid-cols-4 text-xs">
                                <select
                                  value={cand.itemType}
                                  onChange={(e) =>
                                    updateCandidate(cap.id, cap.candidates, cand.id, {
                                      itemType: e.target.value as ItemType,
                                    })
                                  }
                                  className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1.5"
                                >
                                  <option value="task">Task</option>
                                  <option value="deadline">Hard Deadline</option>
                                  <option value="follow_up">Follow-Up</option>
                                  <option value="opportunity">Opportunity</option>
                                  <option value="note">Memory Note</option>
                                </select>

                                <input
                                  type="date"
                                  value={cand.plannedDate || ""}
                                  onChange={(e) =>
                                    updateCandidate(cap.id, cap.candidates, cand.id, {
                                      plannedDate: e.target.value || undefined,
                                    })
                                  }
                                  title="Planned work date"
                                  className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1.5"
                                />

                                <input
                                  type="date"
                                  value={cand.dueDate || ""}
                                  onChange={(e) =>
                                    updateCandidate(cap.id, cap.candidates, cand.id, {
                                      dueDate: e.target.value || undefined,
                                    })
                                  }
                                  title="Hard due date (optional)"
                                  className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1.5"
                                />

                                <input
                                  type="number"
                                  min={5}
                                  step={5}
                                  value={cand.estimatedMinutes}
                                  onChange={(e) =>
                                    updateCandidate(cap.id, cap.candidates, cand.id, {
                                      estimatedMinutes: Number(e.target.value),
                                    })
                                  }
                                  title="Estimated minutes"
                                  className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1.5 font-mono tabular-nums"
                                />
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {cand.provenanceNotes.map((note, idx) => (
                                  <Badge key={idx} tone="neutral">{note}</Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={!candidates.some((c) => c.selected)}
                        onClick={() => actions.confirmExtractedCandidates(cap.id, candidates)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Confirm Selected ({candidates.filter((c) => c.selected).length})
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </section>
    </div>
  );
}
