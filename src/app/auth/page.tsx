"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Lock, Mail, User } from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { AnchorLogo } from "@/components/ui/AnchorLogo";
import { Badge, Button, Card, StateBanner } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function AuthPage() {
  const router = useRouter();
  const { authSession, refreshFromBackend, logoutBackendSession } = useAnchor();
  const [mode, setMode] = useState<"login" | "register" | "recover">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [timezone, setTimezone] = useState(
    () => (typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Asia/Kolkata") || "Asia/Kolkata"
  );
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setSubmitting(true);

    try {
      if (mode === "recover") {
        const res = await apiClient.post<{ dispatched?: boolean; note?: string }>("/api/auth/session", { email });
        setStatusMessage(
          res.dispatched
            ? "Password recovery email requested via Supabase Auth."
            : res.note || "Recovery check completed."
        );
        return;
      }

      if (mode === "register") {
        await apiClient.post("/api/auth/register", { email, password, displayName, timezone });
      } else {
        await apiClient.post("/api/auth/login", { email, password });
      }

      await refreshFromBackend();
      setStatusMessage("Signed in. Redirecting to your workspace...");
      router.push(mode === "register" ? "/onboarding" : "/today");
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 py-6">
      <Link href="/today" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5F6F84] hover:text-[#18283F]">
        <ArrowLeft className="h-4 w-4" /> Back to workspace
      </Link>

      <Card className="space-y-5 p-6">
        <div className="flex items-center justify-between gap-2">
          <AnchorLogo />
          <Badge tone={authSession ? "success" : "neutral"}>
            {authSession ? "Signed In" : "Session Required"}
          </Badge>
        </div>

        {authSession ? (
          <div className="space-y-4 rounded-xl border border-[#BFE2DB] bg-[#E7F4F1] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#19564F]">
              <CheckCircle2 className="h-4 w-4" />
              Signed in as {authSession.displayName}
            </div>
            <p className="text-xs text-[#19564F]">
              {authSession.email} · Auth driver: <span className="font-mono">{authSession.provider}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="primary" onClick={() => router.push("/today")}>
                Open Today
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await logoutBackendSession();
                  setStatusMessage("Signed out cleanly.");
                }}
              >
                Sign Out
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-1">
              {(["login", "register", "recover"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMode(tab);
                    setErrorMessage("");
                    setStatusMessage("");
                  }}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors ${
                    mode === tab ? "bg-[#18283F] text-white" : "text-[#5F6F84] hover:text-[#18283F]"
                  }`}
                >
                  {tab === "recover" ? "Reset" : tab === "login" ? "Sign In" : "Create Account"}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "register" && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#18283F] mb-1">
                    Display Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#18283F]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#18283F] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#18283F]"
                  />
                </div>
              </div>

              {mode !== "recover" && (
                <div>
                  <label htmlFor="auth-password" className="block text-xs font-medium text-[#18283F] mb-1">
                    Password {mode === "register" && <span className="text-[#5F6F84] font-normal">(min 8 chars)</span>}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={mode === "register" ? 8 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#18283F]"
                    />
                  </div>
                </div>
              )}

              {mode === "register" && (
                <div>
                  <label htmlFor="auth-tz" className="block text-xs font-medium text-[#18283F] mb-1">
                    Timezone
                  </label>
                  <select
                    id="auth-tz"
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
              )}

              {errorMessage && (
                <StateBanner tone="danger" title="Authentication failed" description={errorMessage} />
              )}

              {statusMessage && (
                <StateBanner tone="success" title="Success" description={statusMessage} />
              )}

              <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                {submitting
                  ? "Working..."
                  : mode === "register"
                  ? "Create ANCHOR Workspace"
                  : mode === "recover"
                  ? "Send Recovery Request"
                  : "Sign In"}
              </Button>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}
