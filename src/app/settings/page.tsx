"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, Plus, Shield, Tag, Trash2, X } from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { BRAND_CONFIG } from "@/config/brand";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function SettingsPage() {
  const { state, actions, providerReadiness, logoutBackendSession, showToast } = useAnchor();
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [newAreaName, setNewAreaName] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [auditEvents, setAuditEvents] = useState<
    { id: string; actionName: string; safetyTier: string; outcome: string; createdAt: string }[] | null
  >(null);

  const handleExport = async () => {
    try {
      const data = await apiClient.get<Record<string, unknown>>("/api/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `anchor-workspace-export-${state.todayDate}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("success", "Exported workspace JSON from backend");
    } catch (err) {
      showToast("error", "Export failed", err instanceof ApiClientError ? err.message : "Could not export.");
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await apiClient.delete("/api/profile", { confirmDelete: true });
      await logoutBackendSession();
      showToast("info", "Account and owned records deleted");
    } catch (err) {
      showToast("error", "Delete failed", err instanceof ApiClientError ? err.message : "Could not delete account.");
    }
  };

  const loadAuditEvents = async () => {
    try {
      const res = await apiClient.get<{ events: { id: string; actionName: string; safetyTier: string; outcome: string; createdAt: string }[] }>("/api/security/audit");
      setAuditEvents(res.events.slice(0, 12));
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Settings &amp; Privacy</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Profile, timezone, channels, integrations, data ownership, and security audit trail.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { href: "/settings/profile", label: "Profile" },
            { href: "/settings/preferences", label: "Preferences" },
            { href: "/settings/notifications", label: "Notifications" },
            { href: "/settings/integrations", label: "Integrations" },
            { href: "/settings/personal-rules", label: "Rules" },
            { href: "/settings/privacy", label: "Privacy" },
          ].map((tab) => (
            <Link key={tab.href} href={tab.href}>
              <Button variant="secondary" size="sm">{tab.label}</Button>
            </Link>
          ))}
        </div>
      </div>

      {/* Profile & Timezone */}
      <Card className="space-y-4">
        <SectionHeader
          title="Profile &amp; Schedule Boundaries"
          action={
            <Link href="/onboarding">
              <Button variant="secondary" size="sm">Open Setup Wizard</Button>
            </Link>
          }
        />
        <div className="grid gap-4 sm:grid-cols-3 text-sm">
          <div>
            <label htmlFor="set-name" className="block text-xs font-medium text-[#18283F] mb-1">Display Name</label>
            <input
              id="set-name"
              type="text"
              value={state.profile.name}
              onChange={(e) => actions.updateProfile({ name: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-tz" className="block text-xs font-medium text-[#18283F] mb-1">Timezone</label>
            <select
              id="set-tz"
              value={state.profile.timezone}
              onChange={(e) => actions.updateProfile({ timezone: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm"
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="America/New_York">America/New_York (ET)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
              <option value="Europe/London">Europe/London (GMT/BST)</option>
              <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
              <option value="UTC">UTC</option>
            </select>
          </div>
          <div>
            <span className="block text-xs font-medium text-[#18283F] mb-1">Brand Configuration</span>
            <p className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-1.5 text-sm font-mono">
              {BRAND_CONFIG.name} ({BRAND_CONFIG.version})
            </p>
          </div>
        </div>
      </Card>

      {/* Life Areas & Tags */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <SectionHeader title="Life Areas" subtitle="Edit or add personal domains" />
          <div className="flex flex-wrap gap-1.5">
            {state.lifeAreas.map((area) => (
              <span
                key={area.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F5F7FA] px-2.5 py-1 text-xs font-medium text-[#18283F]"
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: area.color }} />
                {area.name}
                {state.lifeAreas.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove ${area.name}`}
                    onClick={() => actions.deleteLifeArea(area.id)}
                    className="text-[#5F6F84] hover:text-[#9F3D45] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newAreaName}
              onChange={(e) => setNewAreaName(e.target.value)}
              placeholder="New life area..."
              className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-sm"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                if (!newAreaName.trim()) return;
                actions.addLifeArea({ name: newAreaName.trim(), color: "#456DE5", description: "" });
                setNewAreaName("");
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
        </Card>

        <Card className="space-y-3">
          <SectionHeader title="Custom Tags" subtitle="Reusable tags across tasks & notes" />
          <div className="flex flex-wrap gap-1.5">
            {state.customTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full border border-[#CBD9FC] bg-[#EAF0FF] px-2.5 py-1 text-xs font-mono text-[#3659C5]"
              >
                <Tag className="h-2.5 w-2.5" /> #{tag}
                <button
                  type="button"
                  aria-label={`Delete #${tag}`}
                  onClick={() => actions.removeCustomTag(tag)}
                  className="hover:text-[#9F3D45] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="New tag..."
              className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-sm"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                if (!newTagName.trim()) return;
                actions.addCustomTag(newTagName);
                setNewTagName("");
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
        </Card>
      </div>

      {/* Privacy & Security */}
      <Card className="space-y-4">
        <SectionHeader
          title="Privacy, AI Transparency &amp; Data Ownership"
          subtitle="You own your data. AI never creates external side effects without confirmation."
        />

        <div className="space-y-2 text-sm">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] p-3 cursor-pointer">
            <div>
              <p className="font-medium text-[#18283F]">Enable AI Organization &amp; Breakdown Assistance</p>
              <p className="text-xs text-[#5F6F84]">
                Server status: {providerReadiness?.gemini ? "Gemini ready" : "Deterministic local fallback active"}
              </p>
            </div>
            <input
              type="checkbox"
              checked={state.profile.aiAssistanceEnabled}
              onChange={(e) => actions.updateProfile({ aiAssistanceEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#456DE5]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] p-3 cursor-pointer">
            <div>
              <p className="font-medium text-[#18283F]">Show Insights Summaries on Reviews</p>
              <p className="text-xs text-[#5F6F84]">Factual counts linked directly to underlying records.</p>
            </div>
            <input
              type="checkbox"
              checked={state.profile.analyticsEnabled}
              onChange={(e) => actions.updateProfile({ analyticsEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#456DE5]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
          <Button variant="secondary" size="sm" onClick={() => void handleExport()}>
            <Download className="h-3.5 w-3.5" /> Export Workspace JSON
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void loadAuditEvents()}>
            <Shield className="h-3.5 w-3.5" /> Inspect Security Audit Log
          </Button>
          {!confirmDeleteAccount ? (
            <Button variant="danger" size="sm" onClick={() => setConfirmDeleteAccount(true)}>
              <Trash2 className="h-3.5 w-3.5" /> Delete Account &amp; Data
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="danger" size="sm" onClick={() => void handleDeleteAccount()}>
                Confirm Permanent Account Deletion
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteAccount(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>

        {auditEvents && (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3 space-y-1.5">
            <p className="text-xs font-semibold text-[#18283F]">Recent Security Audit Events (metadata only)</p>
            {auditEvents.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between text-xs font-mono text-[#5F6F84]">
                <span>{ev.actionName} ({ev.safetyTier})</span>
                <Badge tone={ev.outcome === "denied" ? "danger" : "neutral"}>{ev.outcome}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
