import React from "react";

export function AnchorLogo({
  compact = false,
  tone = "dark",
}: {
  compact?: boolean;
  tone?: "dark" | "light";
}) {
  const ink = tone === "dark" ? "#18283F" : "#FFFFFF";
  const accent = "#456DE5";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="24"
          height="24"
          rx="7"
          fill={tone === "dark" ? "#FFFFFF" : "#223451"}
          stroke={tone === "dark" ? "#E2E8F0" : "#354B6E"}
          strokeWidth="1.5"
        />
        <line x1="14" y1="6.5" x2="14" y2="21.5" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
        <line x1="8" y1="18" x2="20" y2="18" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="14" cy="10" r="2.75" fill={accent} />
      </svg>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className="text-[14px] font-semibold tracking-[0.06em]"
            style={{ color: ink }}
          >
            ANCHOR
          </span>
          <span
            className="text-[10.5px] font-medium mt-0.5"
            style={{ color: tone === "dark" ? "#5F6F84" : "#CBD5E1" }}
          >
            Life Operating System
          </span>
        </span>
      )}
    </span>
  );
}
