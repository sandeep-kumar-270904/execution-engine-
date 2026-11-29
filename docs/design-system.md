# Design System — ANCHOR (V4)

## 1. Visual Character & Identity
ANCHOR embodies editorial restraint and Swiss-inspired structural discipline: warm cool-neutral canvas, deep navy structural ink, one confident primary blue accent, and muted semantic cues.
- **Wordmark:** Custom crisp SVG mark representing a centered alignment point + architectural frame (`#18283F` / `#456DE5`), monochrome-safe, zero AI sparkles or ship clichés.
- **Voice:** Clear, composed, practical, direct — never punitive, never chatty.

---

## 2. Color System & Contrast Verification (Light-First Semantic Tokens)

| Token | Hex | Contrast / Usage Notes |
| :--- | :--- | :--- |
| `--canvas` | `#F5F7FA` | Main application background (warm cool neutral) |
| `--surface` | `#FFFFFF` | Main cards, panels, dialogs, drawers, menus |
| `--surface-subtle` | `#EEF2F7` | Sidebar active hover, subtle inputs, secondary panels |
| `--border` | `#E2E8F0` | 1px standard dividers & borders |
| `--border-strong` | `#CBD5E1` | Input outlines & higher-emphasis separators |
| `--text-primary` | `#18283F` | Main headings & primary body text (~14.5:1 on `#FFFFFF` — AAA) |
| `--text-secondary` | `#5F6F84` | Metadata, helper text, secondary descriptions (~5.0:1 on `#FFFFFF` — AA) |
| `--text-muted` | `#64748B` | Low-emphasis labels (~4.7:1 on `#FFFFFF` AA). `#8793A4` reserved solely for placeholders/disabled hints paired with icons/labels. |
| `--primary` | `#456DE5` | Primary CTA, active nav indicator, focus rings |
| `--primary-hover` | `#3659C5` | Hover/pressed primary action (~5.9:1 white text AA) |
| `--primary-soft` | `#EAF0FF` | Selected backgrounds & accent chips |
| `--teal` | `#27877D` | Calm completion & positive status text/icons (~4.52:1 on `#FFFFFF`) |
| `--teal-soft` | `#E7F4F1` | Positive banner & chip surface |
| `--info` | `#3978B7` | Informative state (~4.75:1 on `#FFFFFF`) |
| `--info-soft` | `#EAF2FA` | Informative surface |
| `--warning` | `#8F5A12` / `#A66C19` | Caution badges (`#8F5A12` used for small text on `#FFF4DE` for >= 4.5:1 AA; `#A66C19` for icons/borders) |
| `--warning-soft` | `#FFF4DE` | Gentle overload/approaching-deadline surface |
| `--danger` | `#9F3D45` / `#B85C63` | Errors & destructive actions (`#9F3D45` for small text >= 5.2:1 AA; `#B85C63` for borders/icons) |
| `--danger-soft` | `#FBECEE` | Error & destructive confirmation surface |

---

## 3. Typography (`geist` Bundled Locally)
Loaded from local npm package `geist` (`GeistSans`, `GeistMono`) — zero runtime CDN dependency.
- **Scale:**
  - `display`: `clamp(1.75rem, 2.5vw, 2.125rem)` (28–34px), weight `600`, line-height `1.15`
  - `h1`: `clamp(1.5rem, 2vw, 1.875rem)` (24–30px), weight `600`, line-height `1.2`, `-0.02em`
  - `h2`: `1.25rem–1.375rem` (20–22px), weight `600`, line-height `1.3`
  - `h3`: `1rem` (16px), weight `600`, line-height `1.35`
  - `body`: `0.9375rem` (15px), weight `400`, line-height `1.5`
  - `label`: `0.8125rem` (13px), weight `500`, line-height `1.4`
  - `caption`: `0.75rem` (12px), weight `400–500`, line-height `1.4`
- **Tabular Numerals:** `tabular-nums` applied on timers, duration budgets, counts, and calendar timestamps (`font-mono` reserved strictly for timers, timestamps, IDs, and technical metadata).

---

## 4. Spacing, Radii, Elevation & Motion
- **Base spacing:** 4px (`4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80`)
- **Radii:** controls `6–8px`, inputs/buttons `8–10px`, cards/panels `12–14px`, large dialogs `16px`, status chips `9999px`
- **Elevation:** 1px crisp `--border` primary separation; subtle shadow (`0 8px 24px -4px rgba(24, 40, 63, 0.08)`) only for floating popovers, command palette, and drawers.
- **Motion:** 120–200ms cubic-bezier ease-out transitions; `prefers-reduced-motion` reduces all transitions/animations cleanly.

---

## 5. Accessibility Targets (WCAG 2.2 AA)
- Visible `:focus-visible` outline (`2px solid #456DE5`, `2px` offset)
- Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`) and single `<h1>` per route
- Minimum `44x44px` hit targets on mobile controls and primary interactive buttons
- Keyboard-first `Cmd/Ctrl + K` command palette, `Esc` modal dismissal, and no single-letter capture interception inside form inputs
- Color always paired with visible icon and/or text label (`aria-label` on icon-only controls)
