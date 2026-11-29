"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Bot,
  Calendar,
  Check,
  CheckSquare,
  FileSpreadsheet,
  FileText,
  HardDrive,
  Mail,
  Plug,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { Badge, Button, Card, SectionHeader, StateBanner } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

type GoogleCapabilityKey =
  | "calendar_read"
  | "calendar_write"
  | "gmail_read"
  | "gmail_compose"
  | "gmail_send"
  | "drive_read"
  | "docs_rw"
  | "sheets_rw"
  | "tasks_rw";

const GOOGLE_SERVICE_CARDS: {
  id: string;
  name: string;
  description: string;
  readCap: GoogleCapabilityKey;
  writeCap?: GoogleCapabilityKey;
  scopesLabel: string;
  icon: React.ElementType;
}[] = [
  {
    id: "calendar",
    name: "Google Calendar",
    description: "Read calendar events for real capacity planning and create confirmed work blocks.",
    readCap: "calendar_read",
    writeCap: "calendar_write",
    scopesLabel: "calendar.readonly, calendar.events",
    icon: Calendar,
  },
  {
    id: "gmail",
    name: "Gmail",
    description: "User-initiated message search, email-to-task draft extraction, and confirmed follow-ups.",
    readCap: "gmail_read",
    writeCap: "gmail_send",
    scopesLabel: "gmail.readonly, gmail.compose, gmail.send",
    icon: Mail,
  },
  {
    id: "drive",
    name: "Google Drive",
    description: "Search authorized Drive project files and attach references to Memory or Projects.",
    readCap: "drive_read",
    scopesLabel: "drive.readonly",
    icon: HardDrive,
  },
  {
    id: "docs",
    name: "Google Docs",
    description: "Export approved project checkpoints or weekly summaries to Google Docs.",
    readCap: "docs_rw",
    writeCap: "docs_rw",
    scopesLabel: "documents",
    icon: FileText,
  },
  {
    id: "sheets",
    name: "Google Sheets",
    description: "Append structured rows (e.g. Life Admin logs or skill hours) after confirmation.",
    readCap: "sheets_rw",
    writeCap: "sheets_rw",
    scopesLabel: "spreadsheets",
    icon: FileSpreadsheet,
  },
  {
    id: "tasks",
    name: "Google Tasks",
    description: "Sync tasks between ANCHOR and Google Tasks on demand.",
    readCap: "tasks_rw",
    writeCap: "tasks_rw",
    scopesLabel: "tasks",
    icon: CheckSquare,
  },
];

export default function IntegrationsSettingsPage() {
  const {
    providerReadiness,
    googleStatus,
    aiUsageTotals,
    refreshGoogleStatus,
    showToast,
    setAssistantOpen,
  } = useAnchor();

  const [selectedCaps, setSelectedCaps] = useState<GoogleCapabilityKey[]>([
    "calendar_read",
    "gmail_read",
    "tasks_rw",
  ]);
  const [connecting, setConnecting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [gmailQuery, setGmailQuery] = useState("is:unread");
  const [gmailResult, setGmailResult] = useState<string | null>(null);
  const [driveQuery, setDriveQuery] = useState("project");
  const [driveResult, setDriveResult] = useState<string | null>(null);
  const [tasksResult, setTasksResult] = useState<string | null>(null);

  const toggleCap = (cap: GoogleCapabilityKey) => {
    setSelectedCaps((prev) => (prev.includes(cap) ? prev.filter((c) => c !== cap) : [...prev, cap]));
  };

  const handleConnect = async () => {
    setConnecting(true);
    setActionError(null);
    try {
      const res = await apiClient.post<{ authorizationUrl: string }>("/api/integrations/google/connect", {
        capabilities: ["identity_email", ...selectedCaps],
      });
      window.location.href = res.authorizationUrl;
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : "Could not initiate Google OAuth connection."
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    setActionError(null);
    try {
      await apiClient.post("/api/integrations/google/disconnect");
      await refreshGoogleStatus();
      showToast("info", "Google connection disconnected & tokens removed");
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Could not disconnect.");
    }
  };

  const handleTestGmailSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setGmailResult(null);
    try {
      const res = await apiClient.get<{ count: number; taskDrafts: { suggestedTaskTitle: string }[] }>(
        `/api/integrations/google/gmail?q=${encodeURIComponent(gmailQuery)}`
      );
      setGmailResult(`Matched ${res.count} message(s), extracted ${res.taskDrafts.length} task draft(s).`);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Gmail search failed.");
    }
  };

  const handleTestDriveSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setDriveResult(null);
    try {
      const res = await apiClient.get<{ count: number }>(`/api/integrations/google/drive?q=${encodeURIComponent(driveQuery)}`);
      setDriveResult(`Found ${res.count} Drive file(s) within authorized scope.`);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Drive search failed.");
    }
  };

  const handleTestTasksList = async () => {
    setActionError(null);
    setTasksResult(null);
    try {
      const res = await apiClient.get<{ count: number }>("/api/integrations/google/tasks");
      setTasksResult(`Loaded ${res.count} Google Task(s).`);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Google Tasks read failed.");
    }
  };

  const deferredEcosystemServices =
    googleStatus?.serviceRegistry?.filter((s) => s.implementationState === "deferred") ?? [
      { id: "people", name: "Google Contacts / People API", apiVersion: "v1" },
      { id: "chat", name: "Google Chat", apiVersion: "v1" },
      { id: "slides", name: "Google Slides", apiVersion: "v1" },
      { id: "maps", name: "Google Maps Platform", apiVersion: "v2" },
      { id: "youtube", name: "YouTube Data API", apiVersion: "v3" },
      { id: "meet", name: "Google Meet", apiVersion: "v2" },
      { id: "forms", name: "Google Forms", apiVersion: "v1" },
    ];

  const isConnected =
    googleStatus?.status === "connected" || googleStatus?.status === "connected_test_mode";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Integrations</h1>
            <Badge tone={isConnected ? "success" : googleStatus?.providerConfigured ? "info" : "neutral"}>
              {isConnected
                ? "Google Connected"
                : googleStatus?.providerConfigured
                ? "Ready to Connect"
                : "Not Configured"}
            </Badge>
          </div>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Google Workspace and external notification channels are strictly optional. Every read/write permission is explained before authorization.
          </p>
        </div>
        <Link href="/settings">
          <Button variant="secondary" size="sm">All Settings</Button>
        </Link>
      </div>

      {actionError && <StateBanner tone="danger" title="Integration notice" description={actionError} />}

      {/* Google OAuth Connection Card */}
      <Card className="space-y-4">
        <SectionHeader
          title="Google Workspace OAuth 2.0 (PKCE)"
          subtitle={
            googleStatus?.providerConfigured
              ? "Server credentials detected. Select only the scopes you want to grant."
              : "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI are not configured in .env.local yet."
          }
          action={
            isConnected ? (
              <Button variant="danger" size="sm" onClick={() => void handleDisconnect()}>
                <Unplug className="h-3.5 w-3.5" /> Disconnect &amp; Revoke
              </Button>
            ) : (
              <Button variant="primary" size="sm" disabled={connecting} onClick={() => void handleConnect()}>
                <Plug className="h-3.5 w-3.5" /> {connecting ? "Starting OAuth..." : "Connect Google Account"}
              </Button>
            )
          }
        />

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3.5 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[#18283F]">
            <ShieldCheck className="h-4 w-4 text-[#27877D]" />
            Security &amp; Consent Guarantees
          </div>
          <p className="text-[#5F6F84]">
            Refresh tokens are encrypted server-side with AES-256-GCM. Writes to Google Calendar, Gmail, Docs, Sheets, and Tasks always preview changes and wait for confirmation.
          </p>
          {googleStatus?.grantedScopes && googleStatus.grantedScopes.length > 0 && (
            <p className="font-mono text-[11px] text-[#3659C5] break-all">
              Granted scopes: {googleStatus.grantedScopes.join(", ")}
            </p>
          )}
        </div>

        {!isConnected && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#18283F]">Select scopes to request during OAuth:</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  "calendar_read",
                  "calendar_write",
                  "gmail_read",
                  "gmail_compose",
                  "gmail_send",
                  "drive_read",
                  "docs_rw",
                  "sheets_rw",
                  "tasks_rw",
                ] as GoogleCapabilityKey[]
              ).map((cap) => {
                const active = selectedCaps.includes(cap);
                return (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => toggleCap(cap)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-mono cursor-pointer ${
                      active
                        ? "border-[#456DE5] bg-[#EAF0FF] text-[#3659C5]"
                        : "border-[#E2E8F0] bg-white text-[#5F6F84]"
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                    {cap}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {/* Supported Workspace Service Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {GOOGLE_SERVICE_CARDS.map((svc) => {
          const Icon = svc.icon;
          const scopeGranted =
            isConnected &&
            googleStatus?.grantedScopes.some((s) =>
              s.includes(svc.id === "docs" ? "documents" : svc.id === "sheets" ? "spreadsheets" : svc.id)
            );
          return (
            <Card key={svc.id} className="space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2F7] text-[#456DE5]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h2 className="text-sm font-semibold text-[#18283F]">{svc.name}</h2>
                  </div>
                  <Badge tone={scopeGranted ? "success" : isConnected ? "warm" : "neutral"}>
                    {scopeGranted
                      ? "Authorized"
                      : isConnected
                      ? "Permission Missing"
                      : googleStatus?.providerConfigured
                      ? "Not Connected"
                      : "Not Configured"}
                  </Badge>
                </div>
                <p className="text-xs text-[#5F6F84]">{svc.description}</p>
              </div>
              <p className="font-mono text-[11px] text-[#64748B] pt-2 border-t border-[#EEF2F7]">
                Scopes: {svc.scopesLabel}
              </p>
            </Card>
          );
        })}
      </div>

      {/* Gmail, Drive & Google Tasks Connectors */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-3">
          <SectionHeader
            title="Gmail Search &amp; Task Extraction"
            subtitle="User-initiated search only — never scans inbox in the background."
          />
          <form onSubmit={handleTestGmailSearch} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              aria-label="Gmail search query"
              value={gmailQuery}
              onChange={(e) => setGmailQuery(e.target.value)}
              placeholder="from:advisor OR is:unread"
              className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#18283F]"
            />
            <Button type="submit" variant="secondary" size="sm">
              Search Gmail
            </Button>
          </form>
          {gmailResult && <p className="text-xs text-[#27877D] font-medium">{gmailResult}</p>}
        </Card>

        <Card className="space-y-3">
          <SectionHeader
            title="Google Drive File Search"
            subtitle="Scoped search without bulk indexing or automatic sharing."
          />
          <form onSubmit={handleTestDriveSearch} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              aria-label="Google Drive search query"
              value={driveQuery}
              onChange={(e) => setDriveQuery(e.target.value)}
              placeholder="File keyword..."
              className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#18283F]"
            />
            <Button type="submit" variant="secondary" size="sm">
              Search Drive
            </Button>
          </form>
          {driveResult && <p className="text-xs text-[#27877D] font-medium">{driveResult}</p>}
        </Card>

        <Card className="space-y-3 flex flex-col justify-between">
          <SectionHeader
            title="Google Tasks Sync Check"
            subtitle="Inspect tasks from authorized Google Tasks lists."
          />
          <div className="space-y-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => void handleTestTasksList()}>
              List Google Tasks
            </Button>
            {tasksResult && <p className="text-xs text-[#27877D] font-medium">{tasksResult}</p>}
          </div>
        </Card>
      </div>

      {/* Explicit Deferred Services Registry */}
      <Card className="space-y-3">
        <SectionHeader
          title="Extended Google Ecosystem Registry (Deferred)"
          subtitle="Tracked explicitly in GOOGLE_SERVICE_REGISTRY so unsupported scopes are never faked as live."
        />
        <div className="flex flex-wrap gap-2">
          {deferredEcosystemServices.map((svc) => (
            <div key={svc.id} className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-1.5 text-xs">
              <span className="font-medium text-[#18283F]">{svc.name}</span>
              <Badge tone="neutral">Deferred</Badge>
            </div>
          ))}
        </div>
      </Card>

      {/* Gemini Intelligence & Notification Provider Readiness */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#456DE5]" />
              <h2 className="text-sm font-semibold text-[#18283F]">Gemini Intelligence &amp; Grounded Search</h2>
            </div>
            <Badge tone={providerReadiness?.gemini ? "success" : "neutral"}>
              {providerReadiness?.gemini ? "Provider Ready" : "Fallback Mode"}
            </Badge>
          </div>
          <p className="text-xs text-[#5F6F84]">
            {providerReadiness?.gemini
              ? "GEMINI_API_KEY configured for organization, research grounding, URL extract, and multimodal capture."
              : "GEMINI_API_KEY not configured. Core workflow and deterministic brain-dump parser remain fully active."}
          </p>
          {aiUsageTotals && (
            <p className="font-mono text-xs text-[#5F6F84] tabular-nums">
              Usage: {aiUsageTotals.providerCalls} live · {aiUsageTotals.fallbackCalls} fallback ·{" "}
              {aiUsageTotals.inputTokensEst + aiUsageTotals.outputTokensEst} est tokens
            </p>
          )}
          <Button size="sm" variant="secondary" onClick={() => setAssistantOpen(true)}>
            <BookOpen className="h-3.5 w-3.5" /> Open Ask ANCHOR
          </Button>
        </Card>

        <Card className="space-y-3">
          <SectionHeader
            title="Notification Delivery Providers"
            subtitle="Readiness status from server environment"
            action={
              <Link href="/settings/notifications">
                <Button size="sm" variant="secondary">Channel Settings</Button>
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] p-2.5 flex items-center justify-between">
              <span>Email (Resend)</span>
              <Badge tone={providerReadiness?.email ? "success" : "neutral"}>
                {providerReadiness?.email ? "Ready" : "Not Configured"}
              </Badge>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] p-2.5 flex items-center justify-between">
              <span>WhatsApp Cloud</span>
              <Badge tone={providerReadiness?.whatsapp ? "success" : "neutral"}>
                {providerReadiness?.whatsapp ? "Ready" : "Not Configured"}
              </Badge>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] p-2.5 flex items-center justify-between">
              <span>Web Push (VAPID)</span>
              <Badge tone={providerReadiness?.webPush ? "success" : "neutral"}>
                {providerReadiness?.webPush ? "Ready" : "Not Configured"}
              </Badge>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] p-2.5 flex items-center justify-between">
              <span>SMS Gateway</span>
              <Badge tone={providerReadiness?.sms ? "success" : "neutral"}>
                {providerReadiness?.sms ? "Ready" : "Not Configured"}
              </Badge>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
