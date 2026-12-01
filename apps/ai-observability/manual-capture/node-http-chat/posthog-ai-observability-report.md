# PostHog AI Observability setup

> ⚠️ **Runtime verification remains:** the TypeScript build passes, but an Ollama-compatible endpoint is required to send a real chat turn and confirm the trace tree in PostHog.

## Integration

- Selected the **manual-capture** workflow because this Node project makes model calls with plain `fetch` and has no vendor LLM SDK.
- Reused the existing `posthog-node` client in `src/posthog.ts`; its existing product analytics initialization, identification, captures, and shutdown behavior were not changed.
- Added manual AI Observability events in `src/index.ts`:
  - Every `complete()` call emits a `$ai_generation` with the Ollama provider, model, request messages, completion/tool-call output, parsed token counts, HTTP status, latency, tool definitions, and LLM endpoint.
  - One UUID `$ai_trace_id` is minted per `Thread.ask()` turn and reused for every generation and tool span in that turn.
  - The existing thread ID is used as `$ai_session_id`, grouping both turns into one conversation session; the existing stable user ID remains the event `distinctId`.
  - The `lookup_order` dispatch emits a `$ai_span` nested under the preceding generation. The final generation is nested under that span, yielding a generation → tool span → generation tree when the model invokes the tool.
- Added the required local environment values in `.env` using the existing `POSTHOG_PROJECT_API_KEY` and `POSTHOG_HOST` names. No credentials were added to source code.
- Added `.posthog-wizard-cache/.posthog-ai.json` for the setup report pipeline.

## Verification

Dependencies were restored with `pnpm install`, and the configured TypeScript build (`pnpm build`) passes.

With the local Ollama-compatible endpoint available and the PostHog environment values loaded at runtime, run the project’s chat path (`pnpm start`). It sends two turns in the same `thread_abc` conversation. Open **AI Observability → Traces** and check:

1. Both turns share one `$ai_session_id` (`thread_abc`).
2. Each turn has a distinct trace ID.
3. The first tool-enabled turn contains a generation, `lookup_order` span, and final generation in a parent-child chain.
4. The second turn contains one generation and is attributed to the existing user ID.
5. Generations show provider `ollama`, model `llama3.2`, token counts, latency, and prompt/completion content.

This integration is wired but unverified until that run produces the expected trace tree.

## Privacy mode

Manual capture does not apply an SDK-wide `privacyMode` switch. The capture calls in `src/index.ts` explicitly send `$ai_input` and `$ai_output_choices`, so prompt and completion content will be stored in PostHog.

Before sending prompts or responses that must not be stored, redact or omit those properties from the manual `$ai_generation` payload at the capture call site. This affects newly captured events only and does not remove custom properties or data already stored. See [AI Observability privacy mode](https://posthog.com/docs/ai-observability/privacy-mode).
