"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Copy, ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";
import type { MemoryRecord } from "@/domain/models";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { TagPicker } from "@/components/ui/TagPicker";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function MemoryVaultPage() {
  const { state, actions } = useAnchor();
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | MemoryRecord["kind"]>("all");
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [kind, setKind] = useState<MemoryRecord["kind"]>("decision");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [rationale, setRationale] = useState("");
  const [sourceLabel, setSourceLabel] = useState("User Decision Log");
  const [sourceUrl, setSourceUrl] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [savedNotice, setSavedNotice] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.memories.filter((m) => {
      if (kindFilter !== "all" && m.kind !== kindFilter) return false;
      if (
        q &&
        !m.title.toLowerCase().includes(q) &&
        !m.content.toLowerCase().includes(q) &&
        !m.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [state.memories, query, kindFilter]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
    setRationale("");
    setSourceUrl("");
    setSelectedTags([]);
    setShowAdd(false);
  };

  const saveRecord = (addAnother: boolean) => {
    if (!title.trim() || !content.trim()) return;
    const savedTitle = title.trim();
    if (editingId) {
      actions.updateMemoryRecord(editingId, {
        kind,
        title: savedTitle,
        content: content.trim(),
        rationale: rationale.trim() || undefined,
        sourceLabel: sourceLabel.trim() || "User Entry",
        sourceUrl: sourceUrl.trim() || undefined,
        tags: selectedTags.length > 0 ? selectedTags : [kind],
      });
      resetForm();
      return;
    }

    actions.addMemoryRecord({
      kind,
      title: savedTitle,
      content: content.trim(),
      rationale: rationale.trim() || undefined,
      sourceLabel: sourceLabel.trim() || "User Entry",
      sourceUrl: sourceUrl.trim() || undefined,
      tags: selectedTags.length > 0 ? selectedTags : [kind],
    });

    if (addAnother) {
      setTitle("");
      setContent("");
      setRationale("");
      setSourceUrl("");
      setSelectedTags([]);
      setSavedNotice(`Saved "${savedTitle}". Ready for another note.`);
      setTimeout(() => setSavedNotice(""), 3000);
    } else {
      resetForm();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Personal Memory &amp; Decision Vault</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Every saved note, reference, and decision preserves its source and timestamp. Never hidden profiling.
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
          <Plus className="h-4 w-4" /> Save Note / Decision
        </Button>
      </div>

      {showAdd && (
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveRecord(false);
            }}
            className="space-y-3"
          >
            <h2 className="text-sm font-semibold text-[#18283F]">
              {editingId ? "Edit Memory Record" : "Add Note, Link, or Decision"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                aria-label="Memory entry kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as MemoryRecord["kind"])}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              >
                <option value="decision">Decision Record</option>
                <option value="note">Note</option>
                <option value="link">Link / Reference</option>
              </select>
              <input
                type="text"
                aria-label="Provenance or source label"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="Provenance / Source..."
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
              <input
                type="url"
                aria-label="Optional reference URL"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="Optional reference URL..."
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            </div>
            <input
              type="text"
              aria-label="Entry title or summary"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title or decision summary..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
            />
            <textarea
              rows={2}
              aria-label="Memory context or details"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Context, key facts, or reference details..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
            />
            {kind === "decision" && (
              <input
                type="text"
                aria-label="Decision rationale"
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                placeholder="Why did you make this choice?"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            )}
            <div>
              <span className="block text-xs font-medium text-[#18283F] mb-1">Custom Tags</span>
              <TagPicker selectedTags={selectedTags} onChange={setSelectedTags} />
            </div>
            {savedNotice && <p className="text-xs font-medium text-[#27877D]">{savedNotice}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={resetForm}>
                Cancel
              </Button>
              {!editingId && (
                <Button type="button" variant="secondary" size="sm" onClick={() => saveRecord(true)}>
                  Save &amp; Add Another
                </Button>
              )}
              <Button type="submit" variant="primary" size="sm">
                {editingId ? "Save Changes" : "Save to Vault"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            aria-label="Search memory vault"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Exact search across notes, decisions, and tags..."
            className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
          />
        </div>
        <select
          aria-label="Filter memory kind"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as "all" | MemoryRecord["kind"])}
          className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
        >
          <option value="all">All Records</option>
          <option value="decision">Decisions</option>
          <option value="note">Notes</option>
          <option value="link">Links</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No matching records"
          description="Save notes or architecture/life decisions so you never lose why you chose a path."
          action={
            <Button size="sm" variant="primary" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" /> Save Note / Decision
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((mem) => (
            <Card key={mem.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={mem.kind === "decision" ? "ink" : "accent"}>{mem.kind}</Badge>
                  <Badge tone="neutral">Source: {mem.sourceLabel}</Badge>
                  {mem.tags.map((t) => (
                    <span key={t} className="font-mono text-[11px] text-[#3659C5]">#{t}</span>
                  ))}
                  <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                    {mem.createdAt.slice(0, 10)}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(mem.id);
                      setKind(mem.kind);
                      setTitle(mem.title);
                      setContent(mem.content);
                      setRationale(mem.rationale ?? "");
                      setSourceLabel(mem.sourceLabel);
                      setSourceUrl(mem.sourceUrl ?? "");
                      setSelectedTags(mem.tags);
                      setShowAdd(true);
                    }}
                    aria-label={`Edit ${mem.title}`}
                    className="rounded-lg p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => actions.duplicateMemoryRecord(mem.id)}
                    aria-label={`Duplicate ${mem.title}`}
                    className="rounded-lg p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] transition-colors cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => actions.deleteMemoryRecord(mem.id)}
                    aria-label={`Delete ${mem.title}`}
                    className="rounded-lg p-1.5 text-[#5F6F84] hover:bg-[#FBECEE] hover:text-[#9F3D45] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <h2 className="text-base font-semibold text-[#18283F]">
                <Link href={`/memory/${mem.id}`} className="hover:text-[#456DE5] hover:underline">
                  {mem.title}
                </Link>
              </h2>
              <p className="text-sm text-[#5F6F84]">{mem.content}</p>
              {mem.rationale && (
                <p className="rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] px-3 py-2 text-xs text-[#18283F]">
                  <strong>Rationale:</strong> {mem.rationale}
                </p>
              )}
              {mem.sourceUrl && (
                <a
                  href={mem.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#456DE5] hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> {mem.sourceUrl}
                </a>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
