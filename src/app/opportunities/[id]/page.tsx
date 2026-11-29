"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import type { Opportunity } from "@/domain/models";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

const STAGES: Opportunity["stage"][] = [
  "saved",
  "preparing",
  "applied",
  "interviewing",
  "offer",
  "closed",
];

export default function OpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { state, actions } = useAnchor();
  const opp = state.opportunities.find((o) => o.id === params.id);
  const [newElig, setNewElig] = useState("");
  const [newDoc, setNewDoc] = useState("");
  const [editing, setEditing] = useState(false);
  const [editNextStep, setEditNextStep] = useState(opp?.nextStep ?? "");
  const [editDeadline, setEditDeadline] = useState(opp?.deadlineDate ?? "");

  if (!opp) {
    return (
      <EmptyState
        title="Opportunity not found"
        description="Return to Opportunities to inspect active applications."
        action={
          <Link href="/opportunities">
            <Button variant="secondary" size="sm">
              Back to Opportunities
            </Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/opportunities"
          className="inline-flex items-center gap-1.5 text-sm text-[#44546A] hover:text-[#10213A]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Opportunities
        </Link>
        <Badge tone="warm">Deadline: {opp.deadlineDate}</Badge>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Badge tone="neutral">{opp.category}</Badge>
            <h1 className="mt-2 text-2xl font-semibold text-[#10213A]">{opp.organization}</h1>
            <p className="text-sm text-[#44546A]">{opp.roleTitle} · {opp.location}</p>
          </div>
          <div>
            <label htmlFor="opp-stage" className="block text-[11px] font-medium text-[#6E7B8B] mb-1">
              Pipeline Stage
            </label>
            <select
              id="opp-stage"
              value={opp.stage}
              onChange={(e) =>
                actions.updateOpportunityStage(opp.id, e.target.value as Opportunity["stage"])
              }
              className="rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-3 py-1.5 text-sm font-medium capitalize"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {opp.sourceUrl && (
          <a
            href={opp.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B6B82] hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Original Posting Reference
          </a>
        )}

        <div className="rounded-xl bg-[#FAF8F5] border border-[#E4DDD0] p-3 text-sm space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <strong className="text-[#10213A]">Next Step:</strong>{" "}
              <span className="text-[#44546A]">{opp.nextStep}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditNextStep(opp.nextStep);
                  setEditDeadline(opp.deadlineDate);
                  setEditing((v) => !v);
                }}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  actions.deleteOpportunity(opp.id);
                  router.push("/opportunities");
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-[#A83B3B]" />
              </Button>
            </div>
          </div>
          {editing && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                actions.updateOpportunity(opp.id, {
                  nextStep: editNextStep.trim() || opp.nextStep,
                  deadlineDate: editDeadline || opp.deadlineDate,
                });
                setEditing(false);
              }}
              className="flex flex-wrap gap-2 pt-2 border-t border-[#E4DDD0]"
            >
              <input
                type="text"
                value={editNextStep}
                onChange={(e) => setEditNextStep(e.target.value)}
                className="flex-1 rounded-lg border border-[#D8D0C2] bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="date"
                value={editDeadline}
                onChange={(e) => setEditDeadline(e.target.value)}
                className="rounded-lg border border-[#D8D0C2] bg-white px-2.5 py-1.5 text-xs"
              />
              <Button type="submit" size="sm" variant="primary">Save</Button>
            </form>
          )}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-[#10213A]">
            Eligibility Verification Checklist
          </h2>
          <p className="text-xs text-[#6E7B8B]">
            Extracted eligibility claims remain unverified until you check them against the official source.
          </p>
          <div className="space-y-2">
            {opp.eligibilityNotes.map((note, idx) => (
              <label
                key={idx}
                className="flex items-start gap-2.5 rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] p-2.5 text-xs cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={note.verifiedByUser}
                  onChange={() => actions.toggleOpportunityEligibility(opp.id, idx)}
                  className="mt-0.5 h-4 w-4 accent-[#2B6E4F]"
                />
                <div>
                  <span className="text-[#10213A] block">{note.text}</span>
                  <span className="text-[11px] text-[#6E7B8B]">
                    {note.verifiedByUser ? "Verified by user" : "Unverified"}
                  </span>
                </div>
              </label>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newElig.trim()) return;
              actions.addOpportunityEligibility(opp.id, newElig);
              setNewElig("");
            }}
            className="flex gap-1.5 pt-1"
          >
            <input
              type="text"
              value={newElig}
              onChange={(e) => setNewElig(e.target.value)}
              placeholder="Add eligibility item..."
              className="flex-1 rounded-lg border border-[#E4DDD0] bg-white px-2.5 py-1 text-xs"
            />
            <Button type="submit" size="sm" variant="secondary"><Plus className="h-3 w-3" /></Button>
          </form>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-[#10213A]">Required Documents</h2>
          <div className="space-y-2">
            {opp.requiredDocs.map((doc, idx) => (
              <label
                key={idx}
                className="flex items-center gap-2.5 rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] p-2.5 text-xs cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={doc.ready}
                  onChange={() => actions.toggleOpportunityDoc(opp.id, idx)}
                  className="h-4 w-4 accent-[#1B6B82]"
                />
                <span className={doc.ready ? "line-through text-[#6E7B8B]" : "text-[#10213A]"}>
                  {doc.name}
                </span>
              </label>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newDoc.trim()) return;
              actions.addOpportunityDoc(opp.id, newDoc);
              setNewDoc("");
            }}
            className="flex gap-1.5 pt-1"
          >
            <input
              type="text"
              value={newDoc}
              onChange={(e) => setNewDoc(e.target.value)}
              placeholder="Add required document..."
              className="flex-1 rounded-lg border border-[#E4DDD0] bg-white px-2.5 py-1 text-xs"
            />
            <Button type="submit" size="sm" variant="secondary"><Plus className="h-3 w-3" /></Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
