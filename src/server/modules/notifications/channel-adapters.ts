import { Resend } from "resend";
import { sendNotification as sendWebPushNotification, setVapidDetails } from "web-push";
import type { NotificationChannelId } from "@/domain/models";
import { getProviderReadiness, getServerEnv } from "@/server/config/env";
import { getBackendRepository } from "@/server/db";
import type { NotificationJobEntity } from "@/server/db/types";

export interface DispatchOutcome {
  status: "delivered" | "provider_accepted" | "not_configured" | "transient_error" | "permanent_error";
  providerMessageId?: string;
  detail: string;
}

export interface ChannelDispatcher {
  send(job: NotificationJobEntity, destinationHint?: string): Promise<DispatchOutcome>;
}

export const defaultChannelDispatchers: Record<NotificationChannelId, ChannelDispatcher> = {
  in_app: {
    async send(job) {
      const repo = getBackendRepository();
      const created = await repo.createNotification({
        ownerId: job.ownerId,
        title: job.title,
        body: job.body,
        reason: job.reason,
        type: job.notifType,
        channel: "in_app",
        linkedRoute: job.sourceKind === "task" ? `/tasks/${job.sourceId}` : "/notifications",
        linkedTaskId: job.sourceKind === "task" ? job.sourceId : undefined,
        read: false,
        createdAt: new Date().toISOString(),
      });
      return {
        status: "delivered",
        providerMessageId: created.id,
        detail: "Delivered to In-App Notification Center.",
      };
    },
  },

  email: {
    async send(job, destinationHint) {
      const env = getServerEnv();
      const readiness = getProviderReadiness(env);
      if (!readiness.email) {
        return {
          status: "not_configured",
          detail: "Transactional Email provider (RESEND_API_KEY / EMAIL_FROM_ADDRESS) is not configured.",
        };
      }
      const repo = getBackendRepository();
      const profile = await repo.getProfile(job.ownerId);
      const to = destinationHint || profile?.email;
      if (!to) {
        return { status: "permanent_error", detail: "Recipient email address missing." };
      }
      try {
        const resend = new Resend(env.RESEND_API_KEY);
        const { data, error } = await resend.emails.send({
          from: env.EMAIL_FROM_ADDRESS,
          to,
          subject: `[ANCHOR] ${job.title}`,
          text: `${job.body}\n\nReason: ${job.reason}\nOpen ANCHOR: ${env.NEXT_PUBLIC_APP_URL}/notifications`,
        });
        if (error) {
          return { status: "transient_error", detail: error.message };
        }
        return {
          status: "provider_accepted",
          providerMessageId: data?.id,
          detail: "Accepted by Resend API (awaiting delivery webhook confirmation).",
        };
      } catch (err) {
        return {
          status: "transient_error",
          detail: err instanceof Error ? err.message : "Email transport failure.",
        };
      }
    },
  },

  whatsapp: {
    async send(job, destinationHint) {
      const env = getServerEnv();
      const readiness = getProviderReadiness(env);
      if (!readiness.whatsapp) {
        return {
          status: "not_configured",
          detail: "Official WhatsApp Business Cloud API credentials are not configured.",
        };
      }
      const repo = getBackendRepository();
      const profile = await repo.getProfile(job.ownerId);
      const toPhone = (destinationHint || profile?.phone || "").replace(/[^\d]/g, "");
      if (toPhone.length < 10) {
        return { status: "permanent_error", detail: "Valid E.164 phone number required for WhatsApp." };
      }

      try {
        const res = await fetch(
          `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.WHATSAPP_CLOUD_API_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              recipient_type: "individual",
              to: toPhone,
              type: "template",
              template: {
                name: env.WHATSAPP_TEMPLATE_NAME,
                language: { code: "en" },
                components: [
                  {
                    type: "body",
                    parameters: [
                      { type: "text", text: job.title.slice(0, 120) },
                      { type: "text", text: job.body.slice(0, 240) },
                    ],
                  },
                ],
              },
            }),
          }
        );
        const body = (await res.json().catch(() => ({}))) as {
          messages?: { id: string }[];
          error?: { message: string; code?: number };
        };
        if (!res.ok) {
          const isPermanent = res.status >= 400 && res.status < 500 && res.status !== 429;
          return {
            status: isPermanent ? "permanent_error" : "transient_error",
            detail: body.error?.message ?? `WhatsApp Cloud API HTTP ${res.status}`,
          };
        }
        return {
          status: "provider_accepted",
          providerMessageId: body.messages?.[0]?.id,
          detail: "Submitted via Official WhatsApp Business Cloud API (awaiting webhook status).",
        };
      } catch (err) {
        return {
          status: "transient_error",
          detail: err instanceof Error ? err.message : "WhatsApp API network error.",
        };
      }
    },
  },

  web_push: {
    async send(job) {
      const env = getServerEnv();
      const readiness = getProviderReadiness(env);
      if (!readiness.webPush) {
        return {
          status: "not_configured",
          detail: "VAPID keys for Web Push are not configured.",
        };
      }
      const repo = getBackendRepository();
      const subs = await repo.listPushSubscriptions(job.ownerId);
      if (subs.length === 0) {
        return { status: "permanent_error", detail: "No active browser push subscription registered." };
      }

      setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
      let accepted = 0;
      let lastErr = "";

      for (const sub of subs) {
        try {
          await sendWebPushNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.authSecret },
            },
            JSON.stringify({
              title: job.title,
              body: job.body,
              url: job.sourceKind === "task" ? `/tasks/${job.sourceId}` : "/notifications",
            })
          );
          accepted += 1;
        } catch (err) {
          lastErr = err instanceof Error ? err.message : "Push dispatch failed";
        }
      }

      if (accepted === 0) {
        return { status: "transient_error", detail: lastErr || "All push subscriptions failed." };
      }
      return {
        status: "provider_accepted",
        detail: `Accepted by Web Push service for ${accepted} subscription(s).`,
      };
    },
  },

  sms: {
    async send(job, destinationHint) {
      const env = getServerEnv();
      const readiness = getProviderReadiness(env);
      if (!readiness.sms) {
        return {
          status: "not_configured",
          detail: "Regional SMS provider credentials are not configured.",
        };
      }
      const repo = getBackendRepository();
      const profile = await repo.getProfile(job.ownerId);
      const to = destinationHint || profile?.phone;
      if (!to) {
        return { status: "permanent_error", detail: "Verified phone number required for SMS." };
      }

      try {
        const res = await fetch(env.SMS_PROVIDER_WEBHOOK_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.SMS_PROVIDER_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            senderId: env.SMS_SENDER_ID,
            to,
            message: `[ANCHOR] ${job.title}: ${job.body}`.slice(0, 160),
          }),
        });
        if (!res.ok) {
          return {
            status: res.status === 429 || res.status >= 500 ? "transient_error" : "permanent_error",
            detail: `SMS provider returned HTTP ${res.status}`,
          };
        }
        return { status: "provider_accepted", detail: "Accepted by configured SMS gateway." };
      } catch (err) {
        return {
          status: "transient_error",
          detail: err instanceof Error ? err.message : "SMS network failure.",
        };
      }
    },
  },
};
