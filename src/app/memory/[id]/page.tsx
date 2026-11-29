"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, ExternalLink, Pencil, Trash2 } from "lucide-react";
import type { MemoryRecord } from "@/domain/models";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { TagPicker } from "@/components/ui/TagPicker";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function MemoryEntryDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { state, actions } = useAnchor();

  const record = state.memories.find((m) => m.id === params.id);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(record?.title ?? "");
  const [kind, setKind] = useState<MemoryRecord["kind"]>(record?.kind ?? "note");
  const [content, setContent] = useState(record?.content ?? "");
  const [rationale, setRationale] = useState(record?.rationale ?? "");
  const [sourceUrl, setSourceUrl] = useState(record?.sourceUrl ?? "");
  const [tags, setTags] = useState<string[]>(record?.tags ?? []);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!record) {
    return (
      <EmptyState
        icon={<BookOpen className="h-5 w-5" />}
        title="Memory entry not found"
        description="It may have been archived or permanently deleted."
        action={
          <Link href="/memory">
            <Button variant="secondary" size="sm">Back to Memory Vault</Button>
          </Link>
        }
      />
    );
  }

  const project = state.projects.find((p) => p.id === record.projectId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    actions.updateMemoryRecord(record.id, {
      title: title.trim(),
      kind,
      content: content.trim(),
      rationale: rationale.trim() || undefined,
      sourceUrl: sourceUrl.trim() || undefined,
      tags,
    });
    setEditing(false);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/memory" className="inline-flex items-center gap-1.5 text-sm text-[#5F6F84] hover:text-[#18283F]">
          <ArrowLeft className="h-4 w-4" /> Back to Memory Vault
        </Link>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setTitle(record.title);
              setKind(record.kind);
              setContent(record.content);
              setRationale(record.rationale ?? "");
              setSourceUrl(record.sourceUrl ?? "");
              setTags(record.tags);
              setEditing((v) => !v);
            }}
          >
            <Pencil className="h-3.5 w-3.5" /> {editing ? "Cancel" : "Edit"}
          </Button>
          {!confirmDelete ? (
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-3.5 w-3.5 text-[#9F3D45]" /> Delete
            </Button>
          ) : (
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                actions.deleteMemoryRecord(record.id);
                router.push("/memory");
              }}
            >
              Confirm Permanent Delete
            </Button>
          )}
        </div>
      </div>

      {editing ? (
        <Card>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <label htmlFor="mem-ed-title" className="block text-xs font-medium text-[#18283F] mb-1">Title</label>
              <input
                id="mem-ed-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="mem-ed-kind" className="block text-xs font-medium text-[#18283F] mb-1">Type</label>
              <select
                id="mem-ed-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as MemoryRecord["kind"])}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              >
                <option value="note">Note</option>
                <option value="decision">Decision</option>
                <option value="link">Link / Resource</option>
                <option value="reference">Reference</option>
              </select>
            </div>
            <div>
              <label htmlFor="mem-ed-content" className="block text-xs font-medium text-[#18283F] mb-1">Content</label>
              <textarea
                id="mem-ed-content"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="mem-ed-rat" className="block text-xs font-medium text-[#18283F] mb-1">Rationale (optional)</label>
              <input
                id="mem-ed-rat"
                type="text"
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="mem-ed-url" className="block text-xs font-medium text-[#18283F] mb-1">Source URL (optional)</label>
              <input
                id="mem-ed-url"
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <TagPicker selectedTags={tags} onChange={setTags} />
            <div className="flex justify-end gap-2">
              <Button variant="primary" size="sm" type="submit">Save Entry</Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">{record.kind}</Badge>
            <Badge tone="neutral">{record.sourceLabel}</Badge>
            <span className="font-mono text-xs text-[#5F6F84] tabular-nums">
              Updated {record.updatedAt.slice(0, 16).replace("T", " ")}
            </span>
          </div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">{record.title}</h1>
          <p className="text-sm text-[#18283F] whitespace-pre-wrap leading-relaxed">{record.content}</p>
          {record.rationale && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3 text-xs text-[#5F6F84]">
              <strong className="text-[#18283F]">Rationale:</strong> {record.rationale}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E2E8F0] text-xs">
            {record.sourceUrl && (
              <a href={record.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#456DE5] hover:underline">
                <ExternalLink className="h-3.5 w-3.5" /> Source link
              </a>
            )}
            {project && (
              <Link href={`/projects/${project.id}`} className="text-[#456DE5] hover:underline">
                Linked project: {project.title}
              </Link>
            )}
            {record.tags.map((t) => (
              <span key={t} className="font-mono text-[#5F6F84]">#{t}</span>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
