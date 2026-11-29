# Assumptions Log — ANCHOR

Recorded reversible engineering and product assumptions made during Phase 0/1 to maintain forward momentum without interrupting the user.

| ID | Category | Assumption | Reversibility & Rationale |
| :--- | :--- | :--- | :--- |
| **A-01** | Workspace Location | Place the new ANCHOR project inside `anchor/` within `c:\Users\edhub\Desktop\Anti Gravity Projects\` rather than at the parent root. | **High:** The parent directory already contains 18+ separate projects plus `docs/` and `supabase/` from `personal-platform`. Scoping to `anchor/` preserves all existing work safely without collisions. |
| **A-02** | Frontend Stack | Use Next.js App Router + React + TypeScript + Tailwind CSS + `lucide-react` + `zod` + Vitest. | **High:** Matches Section 26 preferred stack; custom calm paper-and-ink UI primitives avoid unnecessary heavy third-party component lock-in. |
| **A-03** | Persistence in Phase 1 | Store prototype state in typed React Context synced to browser `localStorage` (`anchor_prototype_v1`) with a one-click "Reset Demo Data" control. | **High:** All UI reads/writes go through typed service interfaces (`src/services/interfaces.ts`), making Phase 2 Supabase replacement clean. |
| **A-04** | Mock AI Behavior | Implement deterministic rule-based natural-language extraction (`domain/mock-parser.ts`) in Phase 1, visibly badged as `Mock AI Preview (Offline)`. | **High:** Demonstrates multi-item brain-dump splitting, date/duration inference, and duplicate detection realistically without pretending live Gemini is connected. |
| **A-05** | Synthetic Sample Data | Seed realistic fictional persona data ("Aarav Sharma", fictional university/internship/project items) with zero real personal credentials or PII. | **High:** Illustrates all 19 screens immediately on first load; resettable anytime. |
| **A-06** | Brand Configurability | Centralize product name (`ANCHOR`), tagline, and wordmark in `src/config/brand.ts`. | **High:** Allows instant renaming before launch with a single config edit. |
| **A-07** | PWA in Phase 1 | Include a valid `manifest.webmanifest` and minimal safe Service Worker (`public/sw.js`) without enabling live background push subscriptions until Phase 4. | **High:** Satisfies PWA structure early while keeping notification channels strictly mock/not-configured in Phase 1. |
| **A-08** | Typography | Load `Plus Jakarta Sans` and `JetBrains Mono` via `next/font/google` with system-ui/monospace fallbacks if offline. | **High:** Ensures crisp readability in both online and sandboxed offline builds. |
