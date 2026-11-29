"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  ExternalLink,
  Globe,
  Link2,
  Send,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { useAnchor } from "@/services/state/AnchorProvider";
import { Badge, Button, StateBanner } from "@/components/ui/Primitives";

interface AssistResponse {
  mode: "gemini" | "deterministic_fallback";
  answer: string;
  citedRecordIds?: string[];
  flaggedInjectionPatterns?: string[];
}

interface ResearchResponse {
  mode: "provider" | "fallback";
  modelId: string;
  answer: string;
  citations: { title: string; uri: string }[];
}

interface UrlExtractResponse {
  mode: "provider" | "fallback";
  url: string;
  flaggedInjectionPatterns: string[];
  draft: {
    summary: string;
    suggestedTasks: { title: string; estimatedMinutes: number; priority: "low" | "medium" | "high" | "critical" }[];
    keyFacts: string[];
  };
}

interface ToolPreviewResponse {
  toolName: string;
  safetyTier: string;
  riskTier?: string;
  result: {
    status?: string;
    proposedAction?: string;
    preview?: Record<string, unknown>;
    task?: { id: string; title: string };
  };
}

interface AllowlistedToolMeta {
  name: string;
  description: string;
  safetyTier: string;
  riskTier: string;
}

export function AssistantPanel() {
  const {
    assistantOpen,
    setAssistantOpen,
    providerReadiness,
    aiUsageTotals,
    actions,
    refreshFromBackend,
    refreshAiUsage,
    showToast,
  } = useAnchor();

  const [tab, setTab] = useState<"assist" | "research" | "url" | "tools">("assist");
  const [promptText, setPromptText] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [assistResult, setAssistResult] = useState<AssistResponse | null>(null);
  const [researchResult, setResearchResult] = useState<ResearchResponse | null>(null);
  const [urlResult, setUrlResult] = useState<UrlExtractResponse | null>(null);

  // Allowlisted tool preview / confirmation gate
  const [toolTaskTitle, setToolTaskTitle] = useState("");
  const [toolPreview, setToolPreview] = useState<ToolPreviewResponse | null>(null);
  const [allowlistedTools, setAllowlistedTools] = useState<AllowlistedToolMeta[]>([]);

  React.useEffect(() => {
    if (!assistantOpen || tab !== "tools" || allowlistedTools.length > 0) return;
    apiClient
      .get<{ tools: AllowlistedToolMeta[] }>("/api/ai/tools/execute")
      .then((res) => setAllowlistedTools(res.tools ?? []))
      .catch(() => {});
  }, [assistantOpen, tab, allowlistedTools.length]);

  if (!assistantOpen) return null;

  const geminiReady = Boolean(providerReadiness?.gemini);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      if (tab === "assist") {
        const res = await apiClient.post<AssistResponse>("/api/ai/assist", {
          question: promptText.trim(),
        });
        setAssistResult(res);
      } else if (tab === "research") {
        const res = await apiClient.post<ResearchResponse>("/api/ai/research", {
          query: promptText.trim(),
          useSearchGrounding: true,
        });
        setResearchResult(res);
      }
      void refreshAiUsage();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Assistant request failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleUrlExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.post<UrlExtractResponse>("/api/ai/url-extract", {
        url: urlInput.trim(),
      });
      setUrlResult(res);
      void refreshAiUsage();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "URL extraction failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleToolPreview = async (confirm: boolean) => {
    if (!toolTaskTitle.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.post<ToolPreviewResponse>("/api/ai/tools/execute", {
        toolName: "create_task_draft",
        args: { title: toolTaskTitle.trim(), estimatedMinutes: 25, priority: "medium" },
        confirm,
      });
      setToolPreview(res);
      if (confirm && res.result.status === "executed") {
        showToast("success", "Tool executed", `Created task: ${res.result.task?.title}`);
        setToolTaskTitle("");
        setToolPreview(null);
        void refreshFromBackend();
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Tool execution failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#18283F]/30"
      role="dialog"
      aria-modal="true"
      aria-labelledby="anchor-assistant-title"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF0FF] text-[#456DE5]">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h2 id="anchor-assistant-title" className="text-sm font-semibold text-[#18283F]">
                Ask ANCHOR
              </h2>
              <p className="text-[11px] text-[#5F6F84]">
                {geminiReady ? "Gemini connected · confirmation gated" : "Fallback mode · zero AI key required"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAssistantOpen(false)}
            aria-label="Close assistant panel"
            className="rounded-lg p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#E2E8F0] bg-[#F5F7FA] px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: "assist", label: "Context Q&A", icon: Sparkles },
                { id: "research", label: "Research", icon: Globe },
                { id: "url", label: "URL Extract", icon: Link2 },
                { id: "tools", label: "Tools", icon: Wrench },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setErrorMsg(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    tab === t.id
                      ? "bg-[#456DE5] text-white"
                      : "text-[#5F6F84] hover:bg-white hover:text-[#18283F]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <Badge tone={geminiReady ? "success" : "neutral"}>
            {geminiReady ? "AI Ready" : "Fallback Mode"}
          </Badge>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!geminiReady && (
            <StateBanner
              tone="info"
              title="GEMINI_API_KEY is not configured"
              description="Context recall works deterministically over your stored ANCHOR records. Live web research citations require GEMINI_API_KEY in .env.local."
            />
          )}

          {errorMsg && (
            <StateBanner
              tone="danger"
              title="Action blocked"
              description={errorMsg}
            />
          )}

          {(tab === "assist" || tab === "research") && (
            <form onSubmit={handleAsk} className="space-y-3">
              <label htmlFor="assistant-query" className="block text-xs font-medium text-[#5F6F84]">
                {tab === "assist"
                  ? "Ask about your tasks, deadlines, commitments, or memory vault"
                  : "Search and synthesize external references (with source links when available)"}
              </label>
              <textarea
                id="assistant-query"
                rows={3}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder={
                  tab === "assist"
                    ? "What is urgent this week and what should I do next?"
                    : "Compare React Query staleTime best practices..."
                }
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#8793A4]"
              />
              <Button type="submit" variant="primary" size="sm" disabled={loading || !promptText.trim()}>
                <Send className="h-3.5 w-3.5" />
                {loading ? "Working..." : tab === "assist" ? "Ask ANCHOR" : "Run Research"}
              </Button>
            </form>
          )}

          {tab === "assist" && assistResult && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#18283F]">Response</span>
                <Badge tone={assistResult.mode === "gemini" ? "accent" : "neutral"}>
                  {assistResult.mode === "gemini" ? "Gemini" : "Deterministic Context"}
                </Badge>
              </div>
              <p className="text-sm text-[#18283F] whitespace-pre-wrap leading-relaxed">{assistResult.answer}</p>
              {assistResult.citedRecordIds && assistResult.citedRecordIds.length > 0 && (
                <p className="text-xs text-[#5F6F84] font-mono">
                  Matched record IDs: {assistResult.citedRecordIds.join(", ")}
                </p>
              )}
            </div>
          )}

          {tab === "research" && researchResult && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#18283F]">Synthesis</span>
                <Badge tone={researchResult.mode === "provider" ? "accent" : "neutral"}>
                  {researchResult.mode === "provider" ? "Search Grounded" : "Fallback"}
                </Badge>
              </div>
              <p className="text-sm text-[#18283F] whitespace-pre-wrap leading-relaxed">{researchResult.answer}</p>
              {researchResult.citations.length > 0 ? (
                <div className="space-y-1 pt-1 border-t border-[#E2E8F0]">
                  <p className="text-xs font-semibold text-[#5F6F84]">Sources</p>
                  {researchResult.citations.map((c, idx) => (
                    <a
                      key={idx}
                      href={c.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-xs text-[#456DE5] hover:underline break-all"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      {c.title}
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5F6F84]">No external grounding URLs returned.</p>
              )}
            </div>
          )}

          {tab === "url" && (
            <div className="space-y-3">
              <form onSubmit={handleUrlExtract} className="space-y-2.5">
                <label htmlFor="url-extract-input" className="block text-xs font-medium text-[#5F6F84]">
                  Public HTTPS URL (SSRF-guarded — private IPs and localhost blocked)
                </label>
                <input
                  id="url-extract-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com/article"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                />
                <Button type="submit" variant="primary" size="sm" disabled={loading || !urlInput.trim()}>
                  <Link2 className="h-3.5 w-3.5" />
                  {loading ? "Extracting..." : "Extract Draft"}
                </Button>
              </form>

              {urlResult && (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#18283F]">Draft Extraction (Unconfirmed)</span>
                    <Badge tone="warm">Review required</Badge>
                  </div>
                  {urlResult.flaggedInjectionPatterns.length > 0 && (
                    <div className="flex items-center gap-2 rounded-lg bg-[#FFF4DE] p-2 text-xs text-[#8F5A12]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Prompt-injection pattern sanitized from external text.
                    </div>
                  )}
                  <p className="text-sm text-[#18283F]">{urlResult.draft.summary}</p>
                  {urlResult.draft.suggestedTasks.map((t, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                      <span className="text-xs font-medium text-[#18283F]">{t.title}</span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          actions.addTask({
                            title: t.title,
                            itemType: "task",
                            status: "planned",
                            priority: t.priority,
                            estimatedMinutes: t.estimatedMinutes,
                            energy: "medium",
                            lifeAreaId: "area-personal",
                            tags: ["url-extract"],
                            reminderOffsets: [],
                            subtasks: [],
                            dependsOnIds: [],
                            provenance: { title: "extracted" },
                          })
                        }
                      >
                        <Check className="h-3.5 w-3.5" /> Confirm Add
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "tools" && (
            <div className="space-y-3">
              <p className="text-xs text-[#5F6F84]">
                Every state-changing tool runs through an explicit two-step preview and confirmation gate.
              </p>
              {allowlistedTools.length > 0 && (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-2.5 space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#18283F]">Allowlisted Server Tools</p>
                  {allowlistedTools.map((tool) => (
                    <div key={tool.name} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-[#18283F] truncate">{tool.name}</span>
                      <Badge tone={tool.riskTier === "tier_0_read" ? "neutral" : "accent"}>
                        {tool.riskTier}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
              <div className="space-y-2">
                <label htmlFor="tool-task-title" className="block text-xs font-medium text-[#5F6F84]">
                  Tool: <span className="font-mono text-[#18283F]">create_task_draft</span>
                </label>
                <input
                  id="tool-task-title"
                  type="text"
                  value={toolTaskTitle}
                  onChange={(e) => setToolTaskTitle(e.target.value)}
                  placeholder="Task title to preview & confirm"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={loading || !toolTaskTitle.trim()}
                  onClick={() => void handleToolPreview(false)}
                >
                  Preview Action
                </Button>
              </div>

              {toolPreview?.result.status === "confirmation_required" && (
                <div className="rounded-xl border border-[#CBD9FC] bg-[#EAF0FF] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#18283F]">Confirm Tool Action</p>
                    {toolPreview.riskTier && <Badge tone="accent">{toolPreview.riskTier}</Badge>}
                  </div>
                  <pre className="rounded-lg bg-white p-2 text-xs font-mono text-[#18283F] overflow-x-auto">
                    {JSON.stringify(toolPreview.result.preview, null, 2)}
                  </pre>
                  <div className="flex gap-2">
                    <Button variant="primary" size="sm" disabled={loading} onClick={() => void handleToolPreview(true)}>
                      <Check className="h-3.5 w-3.5" /> Confirm & Execute
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setToolPreview(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {aiUsageTotals && (
          <div className="border-t border-[#E2E8F0] bg-[#F5F7FA] px-4 py-2.5 text-[11px] text-[#5F6F84] flex items-center justify-between font-mono tabular-nums">
            <span>Calls: {aiUsageTotals.providerCalls} provider · {aiUsageTotals.fallbackCalls} fallback</span>
            <span>Tokens est: {aiUsageTotals.inputTokensEst + aiUsageTotals.outputTokensEst}</span>
          </div>
        )}
      </div>
    </div>
  );
}
