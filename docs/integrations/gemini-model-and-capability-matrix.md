# Gemini Model & Capability Matrix — ANCHOR

Verified against `@google/genai` (`3.6.1`) and `https://ai.google.dev/gemini-api/docs` (`2026-11-29`).

| Model Role | Default Model ID (Env Override) | Primary Endpoints | Offline / Error Fallback |
| :--- | :--- | :--- | :--- |
| `fast_capture_model` | `gemini-2.5-flash` (`GEMINI_FAST_MODEL`) | `/api/ai/organize`, `/api/ai/breakdown`, `/api/ai/url-extract` | Deterministic NLP/regex parser (`parseBrainDumpMock`) + step breakdown |
| `reasoning_model` | `gemini-2.5-flash` (`GEMINI_REASONING_MODEL`) | `/api/ai/assist`, `/api/ai/research`, `/api/ai/tools/execute` | Authorized record keyword recall + zero fabricated citations |
| `multimodal_model` | `gemini-2.5-flash` (`GEMINI_MULTIMODAL_MODEL`) | `/api/ai/multimodal` | Metadata/attachment draft card without OCR |
| `embedding_model` | `text-embedding-004` (`GEMINI_EMBEDDING_MODEL`) | Semantic memory retrieval (`memory_embeddings`) | Lexical search across user-owned tables |

## Risk Tiers Implemented in Tool Registry
- **Tier 0 (`tier_0_read`):** `list_tasks`, `get_daily_capacity`, `recall_memory`
- **Tier 1/2 (`tier_2_reversible`):** `create_task_draft`, `complete_task` (strictly require `confirm: true`; otherwise return dry-run preview)
- **Tier 3 (`tier_3_external`):** Gmail send, Google Calendar event create, Google Docs export, Google Sheets append, Google Tasks push (strictly confirmation-gated in Google Workspace adapters)
- **Tier 4 (`tier_4_destructive`):** Disconnect Google, delete account (`DELETE /api/profile` with `confirmDelete: true`) — never delegated to autonomous AI tools.
