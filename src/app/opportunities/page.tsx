"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, Calendar, Plus } from "lucide-react";
import type { Opportunity } from "@/domain/models";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function OpportunitiesPage() {
  const { state, actions } = useAnchor();
  const [showAdd, setShowAdd] = useState(false);
  const [org, setOrg] = useState("");
  const [role, setRole] = useState("");
  const [category, setCategory] = useState<Opportunity["category"]>("internship");
  const [deadlineDate, setDeadlineDate] = useState("2026-12-12");
  const [sourceUrl, setSourceUrl] = useState("");
  const [nextStep, setNextStep] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!org.trim() || !role.trim()) return;
    actions.addOpportunity({
      category,
      organization: org.trim(),
      roleTitle: role.trim(),
      location: "TBD",
      sourceUrl: sourceUrl.trim() || undefined,
      deadlineDate,
      stage: "saved",
      eligibilityNotes: [
        { text: "Review official posting to verify eligibility criteria", verifiedByUser: false },
      ],
      requiredDocs: [{ name: "Updated Resume", ready: false }],
      nextStep: nextStep.trim() || "Verify eligibility and checklist items",
    });
    setOrg("");
    setRole("");
    setSourceUrl("");
    setNextStep("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Opportunities Tracker</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Track internships, placements, scholarships, and competitions. Eligibility claims remain flagged until verified by you.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowAdd((s) => !s)}>
          <Plus className="h-4 w-4" /> Add Opportunity
        </Button>
      </div>

      {showAdd && (
        <Card>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                aria-label="Organization name"
                value={org}
                onChange={(e) => setOrg(e.target.value)}
                placeholder="Organization..."
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
              <input
                type="text"
                aria-label="Role or program title"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role or program title..."
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
              <select
                aria-label="Opportunity category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Opportunity["category"])}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              >
                <option value="internship">Internship</option>
                <option value="job">Job</option>
                <option value="placement">Campus Placement</option>
                <option value="scholarship">Scholarship</option>
                <option value="competition">Competition</option>
                <option value="event">Event</option>
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="date"
                aria-label="Application deadline date"
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              />
              <input
                type="url"
                aria-label="Source posting URL"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="Posting URL (optional)"
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
              <input
                type="text"
                aria-label="Next preparation step"
                value={nextStep}
                onChange={(e) => setNextStep(e.target.value)}
                placeholder="Next preparation step..."
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Opportunity
              </Button>
            </div>
          </form>
        </Card>
      )}

      {state.opportunities.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No opportunities tracked yet"
          description="Keep applications, fellowships, and competitions organized with deadlines and verified document checklists."
          action={
            <Button variant="primary" size="sm" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" /> Add Opportunity
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {state.opportunities.map((opp) => {
            const unverifiedCount = opp.eligibilityNotes.filter((n) => !n.verifiedByUser).length;
            const docsReady = opp.requiredDocs.filter((d) => d.ready).length;

            return (
              <Card key={opp.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-[#456DE5]" />
                    <Badge tone="neutral">{opp.category}</Badge>
                    <Badge tone={opp.stage === "interviewing" ? "success" : "accent"}>
                      {opp.stage}
                    </Badge>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[#8F5A12]">
                    <Calendar className="h-3.5 w-3.5" />
                    Due {opp.deadlineDate}
                  </span>
                </div>

                <div>
                  <Link
                    href={`/opportunities/${opp.id}`}
                    className="text-lg font-semibold text-[#18283F] hover:text-[#456DE5] transition-colors"
                  >
                    {opp.organization} — {opp.roleTitle}
                  </Link>
                  <p className="text-xs text-[#64748B] mt-0.5">{opp.location}</p>
                </div>

                <div className="rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] p-2.5 text-xs">
                  <strong className="text-[#18283F]">Next Step:</strong>{" "}
                  <span className="text-[#5F6F84]">{opp.nextStep}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[#5F6F84] font-mono tabular-nums">
                      Docs {docsReady}/{opp.requiredDocs.length}
                    </span>
                    {unverifiedCount > 0 && (
                      <Badge tone="warm">{unverifiedCount} eligibility unverified</Badge>
                    )}
                  </div>
                  <Link
                    href={`/opportunities/${opp.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#456DE5] hover:underline"
                  >
                    Open Prep <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
