"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, CheckCircle2, Plug, Plus } from "lucide-react";
import { AnchorLogo } from "@/components/ui/AnchorLogo";
import { Badge, Button, Card, StateBanner } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

const SUGGESTED_AREAS = [
  { name: "Work & Career", color: "#456DE5" },
  { name: "College / Study", color: "#3978B7" },
  { name: "Projects", color: "#27877D" },
  { name: "Health", color: "#27877D" },
  { name: "Finance", color: "#A66C19" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { state, actions, googleStatus, authSession } = useAnchor();

  const [name, setName] = useState(state.profile.name || authSession?.displayName || "");
  const [timezone, setTimezone] = useState(
    state.profile.timezone || (typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Asia/Kolkata")
  );
  const [workStartHour, setWorkStartHour] = useState(state.profile.workStartHour);
  const [workEndHour, setWorkEndHour] = useState(state.profile.workEndHour);
  const [bufferMinutes, setBufferMinutes] = useState(state.profile.bufferMinutesPerDay);
  const [priorityCap, setPriorityCap] = useState(state.profile.dailyPriorityCap);
  const [newArea, setNewArea] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    actions.updateProfile({
      name: name.trim() || authSession?.displayName || "Workspace Member",
      timezone,
      workStartHour,
      workEndHour,
      bufferMinutesPerDay: bufferMinutes,
      dailyPriorityCap: priorityCap,
      onboardingCompleted: true,
    });
    setSavedNotice(true);
    setTimeout(() => router.push("/today"), 400);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge tone="accent">Optional Setup</Badge>
          <h1 className="mt-2 text-2xl font-semibold text-[#18283F] tracking-tight">
            Calibrate ANCHOR to your real schedule
          </h1>
          <p className="mt-1 text-sm text-[#5F6F84]">
            Skip anytime or refine later in Settings. Protected buffers prevent overloaded daily plans.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => router.push("/today")}>
          Skip to Today
        </Button>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#18283F]">
            <AnchorLogo compact />
            Personal Context &amp; Timezone
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ob-name" className="block text-xs font-medium text-[#18283F] mb-1">
                Display Name
              </label>
              <input
                id="ob-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              />
            </div>
            <div>
              <label htmlFor="ob-tz" className="block text-xs font-medium text-[#18283F] mb-1">
                Timezone
              </label>
              <select
                id="ob-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="America/New_York">America/New_York (ET)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                <option value="Europe/London">Europe/London (GMT/BST)</option>
                <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="ob-start" className="block text-xs font-medium text-[#18283F] mb-1">
                Day Starts
              </label>
              <input
                id="ob-start"
                type="number"
                min={5}
                max={14}
                value={workStartHour}
                onChange={(e) => setWorkStartHour(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ob-end" className="block text-xs font-medium text-[#18283F] mb-1">
                Day Ends
              </label>
              <input
                id="ob-end"
                type="number"
                min={14}
                max={23}
                value={workEndHour}
                onChange={(e) => setWorkEndHour(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ob-buf" className="block text-xs font-medium text-[#18283F] mb-1">
                Daily Buffer (m)
              </label>
              <input
                id="ob-buf"
                type="number"
                min={0}
                max={240}
                step={15}
                value={bufferMinutes}
                onChange={(e) => setBufferMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ob-cap" className="block text-xs font-medium text-[#18283F] mb-1">
                Priority Cap
              </label>
              <input
                id="ob-cap"
                type="number"
                min={1}
                max={7}
                value={priorityCap}
                onChange={(e) => setPriorityCap(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#18283F]">Life Areas (editable)</h2>
            <span className="text-xs text-[#5F6F84]">{state.lifeAreas.length} active</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {state.lifeAreas.map((a) => (
              <Badge key={a.id} tone="neutral">{a.name}</Badge>
            ))}
            {SUGGESTED_AREAS.filter((s) => !state.lifeAreas.some((a) => a.name === s.name)).map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => actions.addLifeArea({ name: s.name, color: s.color, description: "" })}
                className="rounded-full border border-dashed border-[#CBD5E1] px-2.5 py-0.5 text-xs text-[#5F6F84] hover:border-[#456DE5] hover:text-[#456DE5] cursor-pointer"
              >
                + {s.name}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              placeholder="Add custom life area..."
              className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                if (!newArea.trim()) return;
                actions.addLifeArea({ name: newArea.trim(), color: "#456DE5", description: "" });
                setNewArea("");
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
        </Card>

        <Card className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#18283F]">
              <Bell className="h-3.5 w-3.5 text-[#456DE5]" /> Reminders &amp; Channels
            </div>
            <p className="text-xs text-[#5F6F84]">
              In-app notifications work immediately. External Email, Push, and WhatsApp channels stay inactive until connected and authorized.
            </p>
            <Link href="/settings/notifications" className="inline-block text-xs font-medium text-[#456DE5] hover:underline">
              Configure channels
            </Link>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#18283F]">
              <Plug className="h-3.5 w-3.5 text-[#456DE5]" /> Optional Google Workspace
            </div>
            <p className="text-xs text-[#5F6F84]">
              Status: {googleStatus?.status ?? "not_configured"}. ANCHOR works completely without connecting Google.
            </p>
            <Link href="/settings/integrations" className="inline-block text-xs font-medium text-[#456DE5] hover:underline">
              Review scopes &amp; integrations
            </Link>
          </div>
        </Card>

        {savedNotice && (
          <StateBanner
            tone="success"
            title="Calibration saved"
            description="Opening Today Command Center..."
            action={<CheckCircle2 className="h-4 w-4 text-[#27877D]" />}
          />
        )}

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => router.push("/today")}>
            Skip Setup
          </Button>
          <Button type="submit" variant="primary">
            Save &amp; Go to Today
          </Button>
        </div>
      </form>
    </div>
  );
}
