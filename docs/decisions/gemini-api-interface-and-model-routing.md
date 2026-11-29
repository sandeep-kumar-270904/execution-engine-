# ADR: Gemini API Interface & Role-Based Model Routing

- **Status:** Accepted (`2026-11-29`)
- **Context:** Checked official `@google/genai` SDK (`v3.6.1`) and Gemini API documentation (`https://ai.google.dev/gemini-api/docs`, `2026-11-29`).
- **Decision:** Use `@google/genai` (`GoogleGenAI`) server-side only, with role-based environment-configurable model routing:
  - `fast_capture_model` (`GEMINI_FAST_MODEL`, default `gemini-2.5-flash`)
  - `reasoning_model` (`GEMINI_REASONING_MODEL`, default `gemini-2.5-flash`)
  - `multimodal_model` (`GEMINI_MULTIMODAL_MODEL`, default `gemini-2.5-flash`)
  - `embedding_model` (`GEMINI_EMBEDDING_MODEL`, default `text-embedding-004`)
- **Consequences:** Model strings never appear hardcoded inside UI or business components, usage is metered in `ai_usage_events`, and every productivity workflow falls back deterministically when `GEMINI_API_KEY` is absent or offline.
