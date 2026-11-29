import React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "warm" | "danger" | "teal";
type ButtonSize = "sm" | "md";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#456DE5] text-white hover:bg-[#3659C5] border border-transparent shadow-xs",
  secondary:
    "bg-white text-[#18283F] hover:bg-[#EEF2F7] border border-[#E2E8F0]",
  ghost:
    "bg-transparent text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] border border-transparent",
  warm:
    "bg-[#FFF4DE] text-[#8F5A12] hover:bg-[#FCE9C3] border border-[#EBD29D]",
  danger:
    "bg-[#FBECEE] text-[#9F3D45] hover:bg-[#F7DCE0] border border-[#E5B8BE]",
  teal:
    "bg-[#E7F4F1] text-[#27877D] hover:bg-[#D5ECE7] border border-[#BFE2DB]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-2 text-xs font-medium min-h-[44px] sm:min-h-[34px] sm:py-1.5",
  md: "px-4 py-2.5 text-sm font-medium min-h-[44px] sm:min-h-[38px] sm:py-2",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-[9px] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}

type BadgeTone = "neutral" | "accent" | "warm" | "success" | "danger" | "ink" | "info";

const BADGE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-[#EEF2F7] text-[#5F6F84] border-[#E2E8F0]",
  accent: "bg-[#EAF0FF] text-[#3659C5] border-[#CBD9FC]",
  info: "bg-[#EAF2FA] text-[#3978B7] border-[#C8DFF4]",
  warm: "bg-[#FFF4DE] text-[#8F5A12] border-[#EBD29D]",
  success: "bg-[#E7F4F1] text-[#27877D] border-[#BFE2DB]",
  danger: "bg-[#FBECEE] text-[#9F3D45] border-[#E5B8BE]",
  ink: "bg-[#18283F] text-white border-[#18283F]",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${BADGE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Card({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
      <div>
        <h2 className="text-[16px] sm:text-[18px] font-semibold text-[#18283F] tracking-[-0.01em]">{title}</h2>
        {subtitle && <p className="text-xs sm:text-[13px] text-[#5F6F84] mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-10 text-center">
      {icon && (
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2F7] text-[#456DE5]">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#18283F]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-xs sm:text-sm text-[#5F6F84]">{description}</p>
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function StateBanner({
  tone = "accent",
  title,
  description,
  action,
}: {
  tone?: "accent" | "warm" | "danger" | "neutral" | "success" | "info";
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  const styles = {
    accent: "bg-[#EAF0FF] border-[#CBD9FC] text-[#18283F]",
    info: "bg-[#EAF2FA] border-[#C8DFF4] text-[#18283F]",
    warm: "bg-[#FFF4DE] border-[#EBD29D] text-[#6E450D]",
    danger: "bg-[#FBECEE] border-[#E5B8BE] text-[#7A282F]",
    success: "bg-[#E7F4F1] border-[#BFE2DB] text-[#19564F]",
    neutral: "bg-[#EEF2F7] border-[#E2E8F0] text-[#18283F]",
  }[tone];

  return (
    <div
      role="status"
      className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${styles}`}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs opacity-90 mt-0.5">{description}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  tone = "accent",
}: {
  value: number;
  max?: number;
  tone?: "accent" | "warm" | "success" | "danger";
}) {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)));
  const fill = {
    accent: "bg-[#456DE5]",
    warm: "bg-[#A66C19]",
    success: "bg-[#27877D]",
    danger: "bg-[#B85C63]",
  }[tone];

  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F7]">
      <div className={`h-full rounded-full transition-all duration-200 ${fill}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading workspace content">
      <div className="h-7 w-48 rounded-lg bg-[#EEF2F7] animate-pulse" />
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <div className="h-4 flex-1 rounded bg-[#EEF2F7] animate-pulse" />
            <div className="h-4 w-20 rounded bg-[#EEF2F7] animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function InlineError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <StateBanner
      tone="danger"
      title="Could not complete request"
      description={message}
      action={
        onRetry ? (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
    />
  );
}
