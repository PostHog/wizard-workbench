# PostHog AI Observability setup

## Implementation

- Selected **OpenAI (Node)** because this Node project calls the OpenAI SDK directly and has no higher-level LLM framework or OpenAI-compatible gateway configured.
- Added `@posthog/ai` and `posthog-node` to `package.json` with the documented major versions.
- Configured `POSTHOG_API_KEY` and `POSTHOG_HOST` in the local `.env`; `.env.example` documents the required variable names without values.
- Wrapped the OpenAI client in `src/index.ts` when PostHog is configured. In development, a missing PostHog token or host logs a clear warning; production continues without telemetry rather than failing the weather assistant.
- Recorded the integration metadata in `.posthog-wizard-cache/.posthog-ai.json`.

## Trace structure

The weather assistant has no conversation field, so one process run is the AI session (`process-${process.pid}`). Each call to `ask()` creates one UUID trace shared by:

1. The initial OpenAI chat completion.
2. The `get_weather` tool span, when the model calls the tool.
3. The follow-up OpenAI chat completion.

The existing `user_123` identifier is attached as the PostHog distinct ID. The tool span includes the tool arguments, result, and elapsed time.

## Verification

The intended trigger is:

```bash
pnpm start
```

Then open **AI Observability → Traces** and inspect the newest trace. A tool-using turn should contain two generations and one `get_weather` span under one trace and one process-scoped session.

**Status: wired and type-checked.** `pnpm install` completed and `pnpm build` (`tsc --noEmit`) passed. No OpenAI request was made during setup, so trace delivery remains for you to validate by running the script and inspecting the newest trace.

## Privacy mode

Privacy mode is explicitly **off** in `src/index.ts` on the `PostHog` constructor (`privacyMode: false`). Prompt and completion content, plus the manually captured tool arguments and result, will be sent to PostHog for AI Observability.

Before handling prompts or responses whose sensitive content must not be stored, change that option to `privacyMode: true` or apply `posthogPrivacyMode: true` to an individual OpenAI request. Privacy mode prevents SDK-captured `$ai_input` and `$ai_output_choices`; it does not remove arbitrary custom properties, manually captured payloads, or data already stored. See [AI Observability privacy mode](https://posthog.com/docs/ai-observability/privacy-mode).
