# Gemini Intelligence Architecture — ANCHOR

## 1. Design Principles

1. **Server-Side Isolation:** `@google/genai` (`GoogleGenAI`) runs strictly on the server. `GEMINI_API_KEY` is never bundled to the client.
2. **Role-Based Model Routing:** Tasks are routed by capability role rather than hardcoding one model string across endpoints:
   - `fast_capture_model` (`GEMINI_FAST_MODEL`, default `gemini-2.5-flash`): low-latency brain-dump classification, task breakdown, and quick normalization.
   - `reasoning_model` (`GEMINI_REASONING_MODEL`, default `gemini-2.5-flash`): multi-step planning synthesis, capacity-aware scheduling tradeoffs, and context Q&A.
   - `multimodal_model` (`GEMINI_MULTIMODAL_MODEL`, default `gemini-2.5-flash`): screenshot/image/audio/PDF structured draft extraction.
   - `embedding_model` (`GEMINI_EMBEDDING_MODEL`, default `text-embedding-004`): semantic vector indexing (`memory_embeddings`) with lexical fallback when offline.
3. **Zero-AI Core Resilience:** Every productivity workflow (`/api/inbox`, `/api/tasks`, `/api/planning/*`, `/api/workflows/*`) functions end-to-end with deterministic local engines when `GEMINI_API_KEY` is missing or quota fails.

---

## 2. Capabilities & Endpoints

| Capability | Endpoint | Model Role | Safety & Output Guarantees |
| :--- | :--- | :--- | :--- |
| Brain dump organize | `POST /api/ai/organize` | `fast_capture_model` | Zod schema validation (`GeminiExtractionSchema`), fallback heuristic parser, confirmation before persistence |
| Task breakdown & First Move | `POST /api/ai/breakdown` | `fast_capture_model` | Suggests draft subtasks; user must confirm before saving |
| Context-grounded assistant | `POST /api/ai/assist` | `reasoning_model` | Prompt-injection guard + server-filtered `owner_id` context + citation IDs |
| Grounded web research | `POST /api/ai/research` | `reasoning_model` | Uses `@google/genai` `googleSearch: {}` tool; returns explicit grounding source URLs; never fabricates citations |
| URL extraction | `POST /api/ai/url-extract` | `fast_capture_model` | Strict SSRF validation (`assertSafeExternalUrl`) + size/MIME limits + untrusted-content delimiter |
| Multimodal capture | `POST /api/ai/multimodal` | `multimodal_model` | Strict MIME allowlist (`image/png`, `image/jpeg`, `image/webp`, `application/pdf`, `audio/*`) + 10 MB cap + draft-only output |
| Allowlisted tool execution | `POST /api/ai/tools/execute` | `reasoning_model` | Explicit tool allowlist (`ANCHOR_AI_TOOLS`); `ownerId` always taken from verified session; mutating tools support dry-run preview & confirmation token |
| Usage & conversation logs | `GET /api/ai/usage`, `GET/POST /api/ai/conversations` | Metering | Records prompt/output token estimates, model role, feature, and status (`provider` / `fallback`) per user |
