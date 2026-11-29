"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ApiClientError, apiClient } from "@/lib/api/client";
import type {
  AdaptiveMode,
  CalendarBlock,
  CustomReminder,
  DeliveryAttempt,
  ExtractedCandidate,
  FocusSession,
  Goal,
  InboxCapture,
  LifeAdminItem,
  LifeArea,
  MemoryRecord,
  NotificationChannelConfig,
  NotificationChannelId,
  NotificationItem,
  OpenLoop,
  Opportunity,
  PersonalRule,
  Project,
  ReviewEntry,
  RoutineItem,
  SkillItem,
  SystemPreviewMode,
  Task,
  UserProfile,
} from "@/domain/models";
import type { AnchorStateSnapshot, IAnchorStoreActions } from "@/services/interfaces";

export type GlobalAddTab = "quick" | "manual" | "batch";
export type GlobalAddRecordType =
  | "task"
  | "event"
  | "reminder"
  | "project"
  | "note"
  | "open_loop"
  | "goal"
  | "routine"
  | "opportunity"
  | "life_admin";

export interface AuthSessionSummary {
  userId: string;
  email: string;
  displayName: string;
  provider: string;
}

export interface ProviderReadinessSummary {
  supabase: boolean;
  supabaseAdmin: boolean;
  gemini: boolean;
  googleOAuth: boolean;
  email: boolean;
  whatsapp: boolean;
  webPush: boolean;
  sms: boolean;
  cronProtected: boolean;
}

export interface GoogleServiceRegistrySummary {
  id: string;
  name: string;
  implementationState: "implemented" | "deferred";
  apiVersion: string;
  scopes: string[];
  readCapabilities: string[];
  writeCapabilities: string[];
  syncStrategy: string;
  sourceDocUrl: string;
  lastVerifiedDate: string;
}

export interface GoogleStatusSummary {
  providerConfigured: boolean;
  status: string;
  googleEmail: string | null;
  grantedScopes: string[];
  lastSyncAt: string | null;
  serviceRegistry?: GoogleServiceRegistrySummary[];
}

export interface AiUsageTotalsSummary {
  inputTokensEst: number;
  outputTokensEst: number;
  providerCalls: number;
  fallbackCalls: number;
}

export interface ToastNotice {
  id: string;
  tone: "success" | "error" | "info" | "warning";
  title: string;
  detail?: string;
}

function localTodayIso(): string {
  return new Date().toLocaleDateString("en-CA");
}

function createEmptySnapshot(): AnchorStateSnapshot {
  return {
    todayDate: localTodayIso(),
    profile: {
      name: "",
      email: "",
      emailVerified: false,
      phone: "",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
      workStartHour: 9,
      workEndHour: 18,
      bufferMinutesPerDay: 60,
      dailyPriorityCap: 3,
      quietHoursStart: "22:30",
      quietHoursEnd: "07:00",
      maxDailyNotifications: 6,
      notificationsPaused: false,
      adaptiveMode: "normal",
      aiAssistanceEnabled: true,
      analyticsEnabled: false,
      onboardingCompleted: true,
    },
    lifeAreas: [],
    customTags: [],
    inbox: [],
    tasks: [],
    projects: [],
    calendarBlocks: [],
    openLoops: [],
    memories: [],
    opportunities: [],
    goals: [],
    skills: [],
    routines: [],
    lifeAdmin: [],
    customReminders: [],
    rules: [],
    channels: [],
    notifications: [],
    deliveryAttempts: [],
    focusSessions: [],
    reviews: [],
    previewMode: "live_prototype",
  };
}

interface AnchorContextValue {
  state: AnchorStateSnapshot;
  actions: IAnchorStoreActions;
  isHydrated: boolean;
  isSessionChecking: boolean;
  isWorkspaceLoading: boolean;
  workspaceError: string | null;
  isOnline: boolean;
  authSession: AuthSessionSummary | null;
  providerReadiness: ProviderReadinessSummary | null;
  googleStatus: GoogleStatusSummary | null;
  aiUsageTotals: AiUsageTotalsSummary | null;
  refreshFromBackend: () => Promise<void>;
  refreshGoogleStatus: () => Promise<void>;
  refreshAiUsage: () => Promise<void>;
  logoutBackendSession: () => Promise<void>;
  toast: ToastNotice | null;
  showToast: (tone: ToastNotice["tone"], title: string, detail?: string) => void;
  dismissToast: () => void;
  quickCaptureOpen: boolean;
  setQuickCaptureOpen: (open: boolean) => void;
  addModalTab: GlobalAddTab;
  setAddModalTab: (tab: GlobalAddTab) => void;
  addModalRecordType: GlobalAddRecordType;
  setAddModalRecordType: (type: GlobalAddRecordType) => void;
  openGlobalAdd: (tab?: GlobalAddTab, recordType?: GlobalAddRecordType) => void;
  preservedDraftTitle: string;
  setPreservedDraftTitle: (text: string) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  assistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
  notificationsDrawerOpen: boolean;
  setNotificationsDrawerOpen: (open: boolean) => void;
  activeFocusTaskId: string | null;
  setActiveFocusTaskId: (taskId: string | null) => void;
}

const AnchorContext = createContext<AnchorContextValue | null>(null);

const subscribeOnlineStatus = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

export function AnchorProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AnchorStateSnapshot>(createEmptySnapshot);
  const isHydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => (typeof navigator !== "undefined" ? navigator.onLine : true),
    () => true
  );
  const [isSessionChecking, setIsSessionChecking] = useState(true);
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [authSession, setAuthSession] = useState<AuthSessionSummary | null>(null);
  const authSessionRef = useRef<AuthSessionSummary | null>(null);

  const [providerReadiness, setProviderReadiness] = useState<ProviderReadinessSummary | null>(null);
  const [googleStatus, setGoogleStatus] = useState<GoogleStatusSummary | null>(null);
  const [aiUsageTotals, setAiUsageTotals] = useState<AiUsageTotalsSummary | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState<GlobalAddTab>("manual");
  const [addModalRecordType, setAddModalRecordType] = useState<GlobalAddRecordType>("task");
  const [preservedDraftTitle, setPreservedDraftTitle] = useState("");
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [notificationsDrawerOpen, setNotificationsDrawerOpen] = useState(false);
  const [activeFocusTaskId, setActiveFocusTaskId] = useState<string | null>(null);

  const showToast = useCallback((tone: ToastNotice["tone"], title: string, detail?: string) => {
    setToast({ id: `toast-${Date.now()}`, tone, title, detail });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const refreshGoogleStatus = useCallback(async () => {
    if (!authSessionRef.current) return;
    try {
      const gs = await apiClient.get<GoogleStatusSummary>("/api/integrations/google/status");
      setGoogleStatus(gs);
    } catch {
      // Leave null if unavailable
    }
  }, []);

  const refreshAiUsage = useCallback(async () => {
    if (!authSessionRef.current) return;
    try {
      const usage = await apiClient.get<{ totals: AiUsageTotalsSummary }>("/api/ai/usage");
      setAiUsageTotals(usage.totals);
    } catch {
      // Ignore optional telemetry failures
    }
  }, []);

  const refreshFromBackend = useCallback(async () => {
    setIsSessionChecking(true);
    setWorkspaceError(null);
    try {
      const [health, sess] = await Promise.all([
        apiClient
          .get<{ providers?: ProviderReadinessSummary; providerReadiness?: ProviderReadinessSummary }>("/api/health")
          .catch(() => null),
        apiClient.get<{ authenticated: boolean; session: AuthSessionSummary | null }>("/api/auth/session"),
      ]);
      const resolvedProviders = health?.providers ?? health?.providerReadiness ?? null;
      if (resolvedProviders) {
        setProviderReadiness(resolvedProviders);
      }
      if (!sess.authenticated || !sess.session) {
        authSessionRef.current = null;
        setAuthSession(null);
        setState(createEmptySnapshot());
        setGoogleStatus(null);
        setAiUsageTotals(null);
        return;
      }

      authSessionRef.current = sess.session;
      setAuthSession(sess.session);
      setIsWorkspaceLoading(true);

      const [exp, notifData, prefData, attemptData, gStatus, aiUsage] = await Promise.all([
        apiClient.get<{
          profile?: UserProfile;
          lifeAreas?: LifeArea[];
          tags?: string[];
          inbox?: InboxCapture[];
          tasks?: Task[];
          projects?: Project[];
          calendar?: CalendarBlock[];
          memory?: MemoryRecord[];
          openLoops?: OpenLoop[];
          opportunities?: Opportunity[];
          lifeAdmin?: LifeAdminItem[];
          goals?: Goal[];
          routines?: RoutineItem[];
          skills?: SkillItem[];
          focusSessions?: FocusSession[];
          reviews?: ReviewEntry[];
          rules?: PersonalRule[];
          customReminders?: CustomReminder[];
          channels?: NotificationChannelConfig[];
        }>("/api/export"),
        apiClient.get<{ notifications: NotificationItem[]; customReminders: CustomReminder[] }>("/api/notifications"),
        apiClient.get<{ channels: NotificationChannelConfig[] }>("/api/notifications/preferences"),
        apiClient.get<{ attempts: Array<{ id: string; jobId: string; idempotencyKey: string; channel: NotificationChannelId; status: string; detail: string; attemptedAt: string }> }>("/api/notifications/attempts"),
        apiClient.get<GoogleStatusSummary>("/api/integrations/google/status").catch(() => null),
        apiClient.get<{ totals: AiUsageTotalsSummary }>("/api/ai/usage").catch(() => null),
      ]);

      setGoogleStatus(gStatus);
      setAiUsageTotals(aiUsage?.totals ?? null);

      const mappedAttempts: DeliveryAttempt[] = (attemptData.attempts ?? []).map((a) => ({
        id: a.id,
        jobId: a.jobId,
        idempotencyKey: a.idempotencyKey,
        notificationTitle: a.detail.split("—")[0]?.trim() || "Reminder dispatch",
        channel: a.channel,
        scheduledFor: a.attemptedAt,
        status:
          a.status === "delivered"
            ? "mock_dispatched"
            : a.status === "provider_accepted"
            ? "mock_dispatched"
            : a.status === "not_configured_skipped"
            ? "not_configured_skipped"
            : a.status === "cancelled"
            ? "cancelled_completed"
            : a.status === "failed"
            ? "failed_mock"
            : "scheduled",
        detail: a.detail,
      }));

      setState((prev) => ({
        ...prev,
        todayDate: localTodayIso(),
        profile: exp.profile ?? prev.profile,
        lifeAreas: exp.lifeAreas ?? [],
        customTags: exp.tags ?? [],
        inbox: exp.inbox ?? [],
        tasks: exp.tasks ?? [],
        projects: exp.projects ?? [],
        calendarBlocks: exp.calendar ?? [],
        memories: exp.memory ?? [],
        openLoops: exp.openLoops ?? [],
        opportunities: exp.opportunities ?? [],
        lifeAdmin: exp.lifeAdmin ?? [],
        goals: exp.goals ?? [],
        routines: exp.routines ?? [],
        skills: exp.skills ?? [],
        focusSessions: exp.focusSessions ?? [],
        reviews: exp.reviews ?? [],
        rules: exp.rules ?? [],
        customReminders: notifData.customReminders ?? exp.customReminders ?? [],
        channels: prefData.channels ?? exp.channels ?? [],
        notifications: notifData.notifications ?? [],
        deliveryAttempts: mappedAttempts,
      }));
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : "Failed to load ANCHOR workspace.");
    } finally {
      setIsSessionChecking(false);
      setIsWorkspaceLoading(false);
    }
  }, []);

  const logoutBackendSession = useCallback(async () => {
    await apiClient.post("/api/auth/logout").catch(() => undefined);
    authSessionRef.current = null;
    setAuthSession(null);
    setState(createEmptySnapshot());
    setGoogleStatus(null);
    setAiUsageTotals(null);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshFromBackend();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshFromBackend]);

  const openGlobalAdd = useCallback((tab: GlobalAddTab = "manual", recordType: GlobalAddRecordType = "task") => {
    setAddModalTab(tab);
    setAddModalRecordType(recordType);
    setQuickCaptureOpen(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape") {
        setCommandPaletteOpen(false);
        setNotificationsDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const runApiMutation = useCallback(
    async <T,>(fn: () => Promise<T>, errorTitle: string, syncAfter = true): Promise<T | null> => {
      if (!authSessionRef.current) {
        showToast("warning", "Sign in required", "Please sign in to save changes to your workspace.");
        return null;
      }
      try {
        const res = await fn();
        if (syncAfter) {
          void refreshFromBackend();
        }
        return res;
      } catch (err) {
        const msg = err instanceof ApiClientError ? err.message : err instanceof Error ? err.message : errorTitle;
        showToast("error", errorTitle, msg);
        void refreshFromBackend();
        return null;
      }
    },
    [refreshFromBackend, showToast]
  );

  const actions = useMemo<IAnchorStoreActions>(() => {
    return {
      setPreviewMode: (previewMode: SystemPreviewMode) => {
        setState((prev) => ({ ...prev, previewMode }));
      },
      updateProfile: (patch: Partial<UserProfile>) => {
        setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
        void runApiMutation(() => apiClient.patch("/api/profile", patch), "Could not save profile changes", false);
      },
      setAdaptiveMode: (mode: AdaptiveMode) => {
        setState((prev) => ({ ...prev, profile: { ...prev.profile, adaptiveMode: mode } }));
        void runApiMutation(() => apiClient.patch("/api/adaptive/mode", { mode }), "Could not switch adaptive mode");
      },

      // Life Areas & Tags
      addLifeArea: (area) => {
        const temp: LifeArea = { ...area, id: `tmp-area-${Date.now()}` };
        setState((prev) => ({ ...prev, lifeAreas: [...prev.lifeAreas, temp] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<LifeArea>("/api/categories/life-areas", area);
          setState((prev) => ({
            ...prev,
            lifeAreas: prev.lifeAreas.map((a) => (a.id === temp.id ? saved : a)),
          }));
          return saved;
        }, "Could not add life area");
        return temp;
      },
      updateLifeArea: (areaId, patch) => {
        setState((prev) => ({
          ...prev,
          lifeAreas: prev.lifeAreas.map((a) => (a.id === areaId ? { ...a, ...patch } : a)),
        }));
        void runApiMutation(() => apiClient.patch(`/api/categories/life-areas/${areaId}`, patch), "Could not update life area");
      },
      deleteLifeArea: (areaId) => {
        setState((prev) => ({ ...prev, lifeAreas: prev.lifeAreas.filter((a) => a.id !== areaId) }));
        void runApiMutation(() => apiClient.delete(`/api/categories/life-areas/${areaId}`), "Could not delete life area");
      },
      addCustomTag: (tag) => {
        const clean = tag.trim().toLowerCase().replace(/^#/, "");
        if (!clean) return;
        setState((prev) => ({
          ...prev,
          customTags: prev.customTags.includes(clean) ? prev.customTags : [...prev.customTags, clean],
        }));
        void runApiMutation(() => apiClient.post("/api/categories/tags", { name: clean }), "Could not save tag", false);
      },
      removeCustomTag: (tag) => {
        setState((prev) => ({ ...prev, customTags: prev.customTags.filter((t) => t !== tag) }));
        void runApiMutation(
          () => apiClient.delete(`/api/categories/tags?name=${encodeURIComponent(tag)}`),
          "Could not delete tag",
          false
        );
      },

      // Inbox & Capture
      captureThought: (rawText, sourceType = "text", attachmentLabel) => {
        const temp: InboxCapture = {
          id: `tmp-cap-${Date.now()}`,
          rawText: rawText.trim(),
          sourceType,
          attachmentLabel,
          createdAt: new Date().toISOString(),
          triageStatus: "unprocessed",
          candidates: [],
        };
        setState((prev) => ({ ...prev, inbox: [temp, ...prev.inbox] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<InboxCapture>("/api/inbox", {
            rawText: rawText.trim(),
            sourceType,
            attachmentLabel: attachmentLabel || undefined,
          });
          setState((prev) => ({ ...prev, inbox: prev.inbox.map((c) => (c.id === temp.id ? saved : c)) }));
          showToast("success", "Saved to Brain Inbox");
          return saved;
        }, "Could not save capture");
        return temp;
      },
      runMockAIParse: (captureId) => {
        const target = state.inbox.find((c) => c.id === captureId);
        if (!target) return;
        void runApiMutation(async () => {
          const res = await apiClient.post<{
            provider: "gemini" | "deterministic_fallback";
            candidates: ExtractedCandidate[];
          }>("/api/ai/organize", {
            rawText: target.rawText,
            referenceDate: state.todayDate,
            captureId,
          });
          setState((prev) => ({
            ...prev,
            inbox: prev.inbox.map((c) =>
              c.id === captureId ? { ...c, triageStatus: "draft_ready", candidates: res.candidates } : c
            ),
          }));
          showToast(
            "info",
            res.provider === "gemini" ? "Gemini organized drafts ready" : "Structured drafts ready (deterministic parser)",
            "Review and confirm items before adding to your workspace."
          );
          void refreshAiUsage();
          return res;
        }, "Could not organize capture", false);
      },
      confirmExtractedCandidates: (captureId, candidates) => {
        const chosen = candidates.filter((c) => c.selected);
        if (chosen.length === 0) return;
        void runApiMutation(async () => {
          await apiClient.post(`/api/inbox/${captureId}/confirm`, { candidates: chosen });
          showToast("success", `Confirmed ${chosen.length} item(s) to workspace`);
        }, "Could not confirm drafts");
      },
      archiveInboxCapture: (captureId) => {
        setState((prev) => ({ ...prev, inbox: prev.inbox.filter((c) => c.id !== captureId) }));
        void runApiMutation(
          () => apiClient.patch(`/api/inbox/${captureId}`, { lifecycleAction: "archive" }),
          "Could not archive capture"
        );
      },

      // Tasks
      addTask: (taskInput) => {
        const now = new Date().toISOString();
        const temp: Task = {
          ...taskInput,
          id: `tmp-task-${Date.now()}`,
          postponeCount: 0,
          history: [{ id: `h-${Date.now()}`, timestamp: now, actor: "user", summary: "Creating..." }],
          createdAt: now,
          updatedAt: now,
        };
        setState((prev) => ({ ...prev, tasks: [temp, ...prev.tasks] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<Task>("/api/tasks", taskInput);
          setState((prev) => ({ ...prev, tasks: prev.tasks.map((t) => (t.id === temp.id ? saved : t)) }));
          showToast("success", "Task saved", saved.title);
          return saved;
        }, "Could not create task");
        return temp;
      },
      batchAddTasks: (items) => {
        const now = new Date().toISOString();
        const temps: Task[] = items.map((item, idx) => ({
          id: `tmp-batch-${Date.now()}-${idx}`,
          title: item.title,
          itemType: item.itemType,
          status: "planned",
          priority: "medium",
          plannedDate: item.plannedDate,
          estimatedMinutes: item.estimatedMinutes ?? 25,
          energy: "medium",
          lifeAreaId: item.lifeAreaId || state.lifeAreas[0]?.id || "area-personal",
          tags: [],
          postponeCount: 0,
          reminderOffsets: [],
          subtasks: [],
          dependsOnIds: [],
          provenance: { title: "user_entered" },
          history: [{ id: `h-${Date.now()}`, timestamp: now, actor: "user", summary: "Batch added" }],
          createdAt: now,
          updatedAt: now,
        }));
        setState((prev) => ({ ...prev, tasks: [...temps, ...prev.tasks] }));
        void runApiMutation(async () => {
          for (const item of items) {
            await apiClient.post("/api/tasks", {
              title: item.title,
              itemType: item.itemType,
              lifeAreaId: item.lifeAreaId || state.lifeAreas[0]?.id || "area-personal",
              estimatedMinutes: item.estimatedMinutes ?? 25,
              plannedDate: item.plannedDate,
            });
          }
          showToast("success", `Saved ${items.length} task(s)`);
        }, "Batch task save partially or fully failed");
        return temps;
      },
      updateTask: (taskId, patch) => {
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t)),
        }));
        void runApiMutation(() => apiClient.patch(`/api/tasks/${taskId}`, patch), "Could not update task");
      },
      duplicateTask: (taskId) => {
        const src = state.tasks.find((t) => t.id === taskId);
        if (!src) return null;
        void runApiMutation(async () => {
          await apiClient.post(`/api/tasks/${taskId}/lifecycle`, { action: "duplicate" });
          showToast("success", "Duplicated task");
        }, "Could not duplicate task");
        return src;
      },
      archiveTask: (taskId) => {
        setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
        void runApiMutation(
          () => apiClient.post(`/api/tasks/${taskId}/lifecycle`, { action: "archive" }),
          "Could not archive task"
        );
      },
      restoreTask: (taskId) => {
        void runApiMutation(
          () => apiClient.post(`/api/tasks/${taskId}/lifecycle`, { action: "restore" }),
          "Could not restore task"
        );
      },
      toggleTaskComplete: (taskId) => {
        const current = state.tasks.find((t) => t.id === taskId);
        if (!current) return;
        const willComplete = current.status !== "completed";
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskId ? { ...t, status: willComplete ? "completed" : "planned" } : t
          ),
        }));
        void runApiMutation(
          () =>
            apiClient.post(`/api/tasks/${taskId}/lifecycle`, {
              action: willComplete ? "complete" : "reopen",
            }),
          "Could not update task status"
        );
      },
      toggleSubtask: (taskId, subtaskId) => {
        const current = state.tasks.find((t) => t.id === taskId);
        if (!current) return;
        const updatedSubtasks = current.subtasks.map((s) =>
          s.id === subtaskId ? { ...s, completed: !s.completed } : s
        );
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, subtasks: updatedSubtasks } : t)),
        }));
        void runApiMutation(
          () => apiClient.patch(`/api/tasks/${taskId}`, { subtasks: updatedSubtasks }),
          "Could not toggle subtask",
          false
        );
      },
      postponeTask: (taskId, newPlannedDate, reason, note) => {
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskId ? { ...t, plannedDate: newPlannedDate, postponeCount: t.postponeCount + 1 } : t
          ),
        }));
        void runApiMutation(async () => {
          await apiClient.post(`/api/tasks/${taskId}/lifecycle`, {
            action: "postpone",
            newPlannedDate,
            reason,
            note,
          });
          showToast("info", "Rescheduled work session", `Planned date moved to ${newPlannedDate}`);
        }, "Could not reschedule task");
      },
      splitTaskIntoSubtasks: (taskId, titles) => {
        if (!titles.length) return;
        void runApiMutation(async () => {
          await apiClient.post(`/api/tasks/${taskId}/lifecycle`, { action: "split", subtaskTitles: titles });
          showToast("success", "Added smaller first steps");
        }, "Could not split task");
      },
      deleteTask: (taskId) => {
        setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
        void runApiMutation(() => apiClient.delete(`/api/tasks/${taskId}`), "Could not delete task");
      },

      // Projects
      addProject: (proj) => {
        const temp: Project = { ...proj, id: `tmp-proj-${Date.now()}` };
        setState((prev) => ({ ...prev, projects: [temp, ...prev.projects] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<Project>("/api/projects", proj);
          setState((prev) => ({ ...prev, projects: prev.projects.map((p) => (p.id === temp.id ? saved : p)) }));
          showToast("success", "Project created", saved.title);
          return saved;
        }, "Could not create project");
        return temp;
      },
      updateProject: (projectId, patch) => {
        setState((prev) => ({
          ...prev,
          projects: prev.projects.map((p) => (p.id === projectId ? { ...p, ...patch } : p)),
        }));
        void runApiMutation(() => apiClient.patch(`/api/projects/${projectId}`, patch), "Could not update project");
      },
      addProjectMilestone: (projectId, title, targetDate) => {
        const p = state.projects.find((item) => item.id === projectId);
        if (!p || !title.trim()) return;
        const milestones = [
          ...p.milestones,
          { id: `ms-${Date.now()}`, title: title.trim(), targetDate: targetDate || undefined, completed: false },
        ];
        void runApiMutation(() => apiClient.patch(`/api/projects/${projectId}`, { milestones }), "Could not add milestone");
      },
      addProjectBlocker: (projectId, blocker) => {
        const p = state.projects.find((item) => item.id === projectId);
        if (!p || !blocker.trim()) return;
        void runApiMutation(
          () => apiClient.patch(`/api/projects/${projectId}`, { blockers: [...p.blockers, blocker.trim()] }),
          "Could not add blocker"
        );
      },
      removeProjectBlocker: (projectId, idx) => {
        const p = state.projects.find((item) => item.id === projectId);
        if (!p) return;
        void runApiMutation(
          () =>
            apiClient.patch(`/api/projects/${projectId}`, {
              blockers: p.blockers.filter((_, i) => i !== idx),
            }),
          "Could not remove blocker"
        );
      },
      archiveProject: (projectId) => {
        void runApiMutation(
          () => apiClient.patch(`/api/projects/${projectId}`, { lifecycleAction: "archive" }),
          "Could not archive project"
        );
      },
      restoreProject: (projectId) => {
        void runApiMutation(
          () => apiClient.patch(`/api/projects/${projectId}`, { lifecycleAction: "restore" }),
          "Could not restore project"
        );
      },
      deleteProject: (projectId) => {
        setState((prev) => ({ ...prev, projects: prev.projects.filter((p) => p.id !== projectId) }));
        void runApiMutation(() => apiClient.delete(`/api/projects/${projectId}`), "Could not delete project");
      },
      updateProjectCheckpoint: (projectId, checkpointPatch) => {
        const p = state.projects.find((item) => item.id === projectId);
        if (!p) return;
        const checkpoint = {
          whatWasDone: checkpointPatch?.whatWasDone ?? p.checkpoint?.whatWasDone ?? "",
          whereStopped: checkpointPatch?.whereStopped ?? p.checkpoint?.whereStopped ?? "",
          whatRemains: checkpointPatch?.whatRemains ?? p.checkpoint?.whatRemains ?? "",
          exactNextAction: checkpointPatch?.exactNextAction ?? p.checkpoint?.exactNextAction ?? "",
          updatedAt: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          projects: prev.projects.map((item) => (item.id === projectId ? { ...item, checkpoint } : item)),
        }));
        void runApiMutation(async () => {
          await apiClient.post(`/api/projects/${projectId}/lifecycle`, {
            action: "checkpoint",
            ...checkpoint,
          });
          showToast("success", "Future-Me checkpoint saved");
        }, "Could not save project checkpoint");
      },
      toggleProjectMilestone: (projectId, milestoneId) => {
        void runApiMutation(
          () => apiClient.post(`/api/projects/${projectId}/lifecycle`, { action: "toggle_milestone", milestoneId }),
          "Could not toggle milestone"
        );
      },
      reviveProject: (projectId, nextActionTitle) => {
        void runApiMutation(async () => {
          await apiClient.post(`/api/projects/${projectId}/lifecycle`, {
            action: "revive",
            nextActionTitle,
          });
          showToast("success", "Project revived with next move");
        }, "Could not revive project");
      },

      // Focus
      logFocusSession: (session) => {
        void runApiMutation(async () => {
          await apiClient.post("/api/focus", session);
          showToast("success", "Focus session recorded", session.taskTitle);
        }, "Could not save focus session");
      },

      // Calendar
      addCalendarBlock: (block) => {
        const temp: CalendarBlock = { ...block, id: `tmp-cal-${Date.now()}` };
        setState((prev) => ({ ...prev, calendarBlocks: [...prev.calendarBlocks, temp] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<CalendarBlock>("/api/calendar", block);
          setState((prev) => ({
            ...prev,
            calendarBlocks: prev.calendarBlocks.map((b) => (b.id === temp.id ? saved : b)),
          }));
          showToast("success", "Calendar block added", saved.title);
          return saved;
        }, "Could not add calendar block");
        return temp;
      },
      updateCalendarBlock: (blockId, patch) => {
        setState((prev) => ({
          ...prev,
          calendarBlocks: prev.calendarBlocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
        }));
        void runApiMutation(() => apiClient.patch(`/api/calendar/${blockId}`, patch), "Could not update block");
      },
      duplicateCalendarBlock: (blockId) => {
        const src = state.calendarBlocks.find((b) => b.id === blockId);
        if (!src) return;
        const { id: _ignored, ...rest } = src;
        void _ignored;
        void runApiMutation(() => apiClient.post("/api/calendar", { ...rest, title: `${src.title} (Copy)` }), "Could not duplicate block");
      },
      deleteCalendarBlock: (blockId) => {
        setState((prev) => ({ ...prev, calendarBlocks: prev.calendarBlocks.filter((b) => b.id !== blockId) }));
        void runApiMutation(() => apiClient.delete(`/api/calendar/${blockId}`), "Could not delete block");
      },

      // Open Loops
      addOpenLoop: (loop) => {
        const temp: OpenLoop = { ...loop, id: `tmp-loop-${Date.now()}`, createdAt: new Date().toISOString() };
        setState((prev) => ({ ...prev, openLoops: [temp, ...prev.openLoops] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<OpenLoop>("/api/commitments", loop);
          setState((prev) => ({
            ...prev,
            openLoops: prev.openLoops.map((l) => (l.id === temp.id ? saved : l)),
          }));
          showToast("success", "Open loop saved");
          return saved;
        }, "Could not save open loop");
        return temp;
      },
      updateOpenLoop: (loopId, patch) => {
        void runApiMutation(() => apiClient.patch(`/api/commitments/${loopId}`, patch), "Could not update commitment");
      },
      updateOpenLoopStatus: (loopId, status) => {
        setState((prev) => ({
          ...prev,
          openLoops: prev.openLoops.map((l) => (l.id === loopId ? { ...l, status } : l)),
        }));
        void runApiMutation(() => apiClient.patch(`/api/commitments/${loopId}`, { status }), "Could not update status");
      },
      deleteOpenLoop: (loopId) => {
        setState((prev) => ({ ...prev, openLoops: prev.openLoops.filter((l) => l.id !== loopId) }));
        void runApiMutation(() => apiClient.delete(`/api/commitments/${loopId}`), "Could not delete open loop");
      },

      // Memory
      addMemoryRecord: (rec) => {
        const now = new Date().toISOString();
        const temp: MemoryRecord = { ...rec, id: `tmp-mem-${Date.now()}`, createdAt: now, updatedAt: now };
        setState((prev) => ({ ...prev, memories: [temp, ...prev.memories] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<MemoryRecord>("/api/memory", rec);
          setState((prev) => ({ ...prev, memories: prev.memories.map((m) => (m.id === temp.id ? saved : m)) }));
          showToast("success", "Saved to Memory Vault");
          return saved;
        }, "Could not save memory");
        return temp;
      },
      updateMemoryRecord: (recordId, patch) => {
        void runApiMutation(() => apiClient.patch(`/api/memory/${recordId}`, patch), "Could not update memory");
      },
      duplicateMemoryRecord: (recordId) => {
        const src = state.memories.find((m) => m.id === recordId);
        if (!src) return;
        const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = src;
        void _id;
        void _c;
        void _u;
        void runApiMutation(() => apiClient.post("/api/memory", { ...rest, title: `${src.title} (Copy)` }), "Could not duplicate memory");
      },
      deleteMemoryRecord: (recordId) => {
        setState((prev) => ({ ...prev, memories: prev.memories.filter((m) => m.id !== recordId) }));
        void runApiMutation(() => apiClient.delete(`/api/memory/${recordId}`), "Could not delete memory");
      },

      // Opportunities
      addOpportunity: (opp) => {
        const temp: Opportunity = { ...opp, id: `tmp-opp-${Date.now()}`, capturedAt: new Date().toISOString() };
        setState((prev) => ({ ...prev, opportunities: [temp, ...prev.opportunities] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<Opportunity>("/api/opportunities", opp);
          setState((prev) => ({
            ...prev,
            opportunities: prev.opportunities.map((o) => (o.id === temp.id ? saved : o)),
          }));
          showToast("success", "Opportunity saved");
          return saved;
        }, "Could not create opportunity");
        return temp;
      },
      updateOpportunity: (oppId, patch) => {
        void runApiMutation(() => apiClient.patch(`/api/opportunities/${oppId}`, patch), "Could not update opportunity");
      },
      updateOpportunityStage: (oppId, stage) => {
        setState((prev) => ({
          ...prev,
          opportunities: prev.opportunities.map((o) => (o.id === oppId ? { ...o, stage } : o)),
        }));
        void runApiMutation(() => apiClient.patch(`/api/opportunities/${oppId}`, { stage }), "Could not change stage");
      },
      addOpportunityEligibility: (oppId, text) => {
        const o = state.opportunities.find((item) => item.id === oppId);
        if (!o || !text.trim()) return;
        void runApiMutation(
          () =>
            apiClient.patch(`/api/opportunities/${oppId}`, {
              eligibilityNotes: [...o.eligibilityNotes, { text: text.trim(), verifiedByUser: true }],
            }),
          "Could not add eligibility note"
        );
      },
      addOpportunityDoc: (oppId, name) => {
        const o = state.opportunities.find((item) => item.id === oppId);
        if (!o || !name.trim()) return;
        void runApiMutation(
          () =>
            apiClient.patch(`/api/opportunities/${oppId}`, {
              requiredDocs: [...o.requiredDocs, { name: name.trim(), ready: false }],
            }),
          "Could not add document requirement"
        );
      },
      toggleOpportunityEligibility: (oppId, idx) => {
        const o = state.opportunities.find((item) => item.id === oppId);
        if (!o) return;
        const next = o.eligibilityNotes.map((e, i) => (i === idx ? { ...e, verifiedByUser: !e.verifiedByUser } : e));
        void runApiMutation(() => apiClient.patch(`/api/opportunities/${oppId}`, { eligibilityNotes: next }), "Could not update eligibility");
      },
      toggleOpportunityDoc: (oppId, idx) => {
        const o = state.opportunities.find((item) => item.id === oppId);
        if (!o) return;
        const next = o.requiredDocs.map((d, i) => (i === idx ? { ...d, ready: !d.ready } : d));
        void runApiMutation(() => apiClient.patch(`/api/opportunities/${oppId}`, { requiredDocs: next }), "Could not update checklist");
      },
      deleteOpportunity: (oppId) => {
        setState((prev) => ({ ...prev, opportunities: prev.opportunities.filter((o) => o.id !== oppId) }));
        void runApiMutation(() => apiClient.delete(`/api/opportunities/${oppId}`), "Could not delete opportunity");
      },

      // Goals, Routines, Skills, Life Admin
      addGoal: (goal) => {
        const temp: Goal = { ...goal, id: `tmp-goal-${Date.now()}` };
        setState((prev) => ({ ...prev, goals: [temp, ...prev.goals] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<Goal>("/api/development/goals", goal);
          setState((prev) => ({ ...prev, goals: prev.goals.map((g) => (g.id === temp.id ? saved : g)) }));
          showToast("success", "Goal saved");
          return saved;
        }, "Could not add goal");
        return temp;
      },
      updateGoal: (goalId, patch) => {
        void runApiMutation(() => apiClient.patch(`/api/development/goals/${goalId}`, patch), "Could not update goal");
      },
      deleteGoal: (goalId) => {
        setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }));
        void runApiMutation(() => apiClient.delete(`/api/development/goals/${goalId}`), "Could not delete goal");
      },
      addRoutine: (routine) => {
        const temp: RoutineItem = { ...routine, id: `tmp-routine-${Date.now()}` };
        setState((prev) => ({ ...prev, routines: [temp, ...prev.routines] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<RoutineItem>("/api/development/routines", routine);
          setState((prev) => ({
            ...prev,
            routines: prev.routines.map((r) => (r.id === temp.id ? saved : r)),
          }));
          showToast("success", "Routine saved");
          return saved;
        }, "Could not save routine");
        return temp;
      },
      updateRoutine: (routineId, patch) => {
        void runApiMutation(() => apiClient.patch(`/api/development/routines/${routineId}`, patch), "Could not update routine");
      },
      deleteRoutine: (routineId) => {
        setState((prev) => ({ ...prev, routines: prev.routines.filter((r) => r.id !== routineId) }));
        void runApiMutation(() => apiClient.delete(`/api/development/routines/${routineId}`), "Could not delete routine");
      },
      toggleRoutineToday: (routineId) => {
        const r = state.routines.find((item) => item.id === routineId);
        if (!r) return;
        const completedToday = !r.completedToday;
        setState((prev) => ({
          ...prev,
          routines: prev.routines.map((item) => (item.id === routineId ? { ...item, completedToday } : item)),
        }));
        void runApiMutation(
          () => apiClient.patch(`/api/development/routines/${routineId}`, { completedToday }),
          "Could not update routine",
          false
        );
      },
      addSkill: (skill) => {
        void runApiMutation(async () => {
          await apiClient.post("/api/development/skills", skill);
          showToast("success", "Skill added");
        }, "Could not add skill");
      },
      toggleLifeAdminDone: (itemId) => {
        const item = state.lifeAdmin.find((i) => i.id === itemId);
        if (!item) return;
        const status = item.status === "done" ? "upcoming" : "done";
        setState((prev) => ({
          ...prev,
          lifeAdmin: prev.lifeAdmin.map((i) => (i.id === itemId ? { ...i, status } : i)),
        }));
        void runApiMutation(() => apiClient.patch(`/api/life-admin/${itemId}`, { status }), "Could not update life admin item");
      },
      addLifeAdminItem: (item) => {
        const temp: LifeAdminItem = { ...item, id: `tmp-admin-${Date.now()}` };
        setState((prev) => ({ ...prev, lifeAdmin: [temp, ...prev.lifeAdmin] }));
        void runApiMutation(async () => {
          const saved = await apiClient.post<LifeAdminItem>("/api/life-admin", item);
          setState((prev) => ({
            ...prev,
            lifeAdmin: prev.lifeAdmin.map((i) => (i.id === temp.id ? saved : i)),
          }));
          showToast("success", "Life admin item added");
          return saved;
        }, "Could not add life admin item");
        return temp;
      },
      updateLifeAdminItem: (itemId, patch) => {
        void runApiMutation(() => apiClient.patch(`/api/life-admin/${itemId}`, patch), "Could not update life admin item");
      },
      deleteLifeAdminItem: (itemId) => {
        setState((prev) => ({ ...prev, lifeAdmin: prev.lifeAdmin.filter((i) => i.id !== itemId) }));
        void runApiMutation(() => apiClient.delete(`/api/life-admin/${itemId}`), "Could not delete life admin item");
      },

      // Reminders & Notifications
      addCustomReminder: (rem) => {
        const temp: CustomReminder = { ...rem, id: `tmp-rem-${Date.now()}`, createdAt: new Date().toISOString() };
        setState((prev) => ({ ...prev, customReminders: [temp, ...prev.customReminders] }));
        void runApiMutation(async () => {
          const res = await apiClient.post<{ reminder: CustomReminder }>("/api/notifications", rem);
          showToast("success", "Reminder scheduled", `${res.reminder.dueDate} at ${res.reminder.dueTime}`);
          return res;
        }, "Could not schedule reminder");
        return temp;
      },
      updateCustomReminder: (reminderId, patch) => {
        void runApiMutation(() => apiClient.patch(`/api/notifications/${reminderId}`, patch), "Could not update reminder");
      },
      deleteCustomReminder: (reminderId) => {
        setState((prev) => ({
          ...prev,
          customReminders: prev.customReminders.filter((r) => r.id !== reminderId),
        }));
        void runApiMutation(() => apiClient.delete(`/api/notifications/${reminderId}`), "Could not delete reminder");
      },
      addReview: (review) => {
        void runApiMutation(async () => {
          await apiClient.post("/api/reviews", review);
          showToast("success", `${review.kind === "daily" ? "Daily" : "Weekly"} review recorded`);
        }, "Could not save review");
      },
      toggleRule: (ruleId) => {
        const r = state.rules.find((item) => item.id === ruleId);
        if (!r) return;
        setState((prev) => ({
          ...prev,
          rules: prev.rules.map((item) => (item.id === ruleId ? { ...item, enabled: !item.enabled } : item)),
        }));
        void runApiMutation(() => apiClient.patch(`/api/rules/${ruleId}`, { enabled: !r.enabled }), "Could not toggle rule");
      },
      updateRuleThreshold: (ruleId, threshold) => {
        void runApiMutation(() => apiClient.patch(`/api/rules/${ruleId}`, { thresholdValue: threshold }), "Could not update rule threshold");
      },
      toggleChannelOptIn: (channelId, optIn) => {
        const current = state.channels.find((c) => c.id === channelId);
        void runApiMutation(async () => {
          await apiClient.patch("/api/notifications/preferences", {
            channel: channelId,
            optedIn: optIn,
            enabled: optIn,
            destinationHint: current?.destinationHint,
          });
          showToast(
            "info",
            optIn ? `Opted into ${current?.label ?? channelId}` : `Opted out of ${current?.label ?? channelId}`
          );
        }, "Could not update channel consent");
      },
      sendMockTestNotification: (channelId) => {
        void runApiMutation(async () => {
          const res = await apiClient.post<{
            status: string;
            detail?: string;
          }>("/api/notifications/test", { channel: channelId });
          showToast(
            res.status === "delivered" || res.status === "provider_accepted" ? "success" : "info",
            `Channel status: ${res.status}`,
            res.detail
          );
          return res;
        }, "Could not trigger test notification");
      },
      markNotificationRead: (notificationId) => {
        setState((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
        }));
        void runApiMutation(
          () => apiClient.patch(`/api/notifications/${notificationId}`, { kind: "notification", read: true }),
          "Could not mark notification read",
          false
        );
      },
      snoozeNotification: (notificationId) => {
        void runApiMutation(
          async () => {
            await apiClient.patch(`/api/notifications/${notificationId}`, {
              kind: "notification",
              read: true,
              snoozeReason: "Snoozed +2h by user",
            });
            showToast("info", "Notification snoozed");
          },
          "Could not snooze notification"
        );
      },
      applyMinimumViableDay: (keepIds, moveToDate) => {
        void runApiMutation(async () => {
          await apiClient.post("/api/adaptive/recovery", {
            keepTaskIds: keepIds,
            moveOthersToDate: moveToDate,
          });
          showToast("success", "Minimum Viable Day plan applied");
        }, "Could not apply recovery plan");
      },
      resetDemoState: () => {
        void refreshFromBackend();
      },
    };
  }, [
    refreshAiUsage,
    refreshFromBackend,
    runApiMutation,
    showToast,
    state.calendarBlocks,
    state.channels,
    state.inbox,
    state.lifeAdmin,
    state.lifeAreas,
    state.memories,
    state.opportunities,
    state.projects,
    state.routines,
    state.rules,
    state.tasks,
    state.todayDate,
  ]);

  return (
    <AnchorContext.Provider
      value={{
        state,
        actions,
        isHydrated,
        isSessionChecking,
        isWorkspaceLoading,
        workspaceError,
        isOnline,
        authSession,
        providerReadiness,
        googleStatus,
        aiUsageTotals,
        refreshFromBackend,
        refreshGoogleStatus,
        refreshAiUsage,
        logoutBackendSession,
        toast,
        showToast,
        dismissToast,
        quickCaptureOpen,
        setQuickCaptureOpen,
        addModalTab,
        setAddModalTab,
        addModalRecordType,
        setAddModalRecordType,
        openGlobalAdd,
        preservedDraftTitle,
        setPreservedDraftTitle,
        commandPaletteOpen,
        setCommandPaletteOpen,
        assistantOpen,
        setAssistantOpen,
        notificationsDrawerOpen,
        setNotificationsDrawerOpen,
        activeFocusTaskId,
        setActiveFocusTaskId,
      }}
    >
      {children}
    </AnchorContext.Provider>
  );
}

export function useAnchor() {
  const ctx = useContext(AnchorContext);
  if (!ctx) throw new Error("useAnchor must be used inside AnchorProvider");
  return ctx;
}
