# PostHog AI Observability setup

> ⚠️ **Needs your attention**
> - Run the weather assistant with valid Anthropic credentials, then confirm the expected trace tree appears in PostHog.

## Status

**Wired and build-verified; delivery unverified.** The project now sends Anthropic generations and weather-tool executions to PostHog AI Observability. `pnpm build` passes. A live run is still needed to confirm ingestion in PostHog.

## Selected integration

- **Variant:** `ai-observability-manual-capture`
- **Reason:** This Node project directly uses `@anthropic-ai/sdk`, but its pinned `0.32.x` version is below the Anthropic wrapper's supported peer range. The vendor SDK was preserved and instrumented with explicit AI events instead of being upgraded.
- **Capture mechanism:** `posthog-node` manual `$ai_generation` and `$ai_span` events.

## Changes made

- Declared `posthog-node` in `package.json`, preserving the existing Anthropic SDK version.
- Added `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` to the local `.env` file using the supplied project configuration. No credentials were written to source code.
- Kept the direct Anthropic client and added explicit `$ai_generation` capture after each model call in `src/index.ts`.
- Created one AI session per `Conversation`, using its `threadId`.
- Created one trace per `Conversation.ask()` turn and attached every model generation in that turn to the same trace.
- Attributed generations and tool spans to the existing `userId`.
- Captured each `get_weather` execution as an `$ai_span` attached to the active turn's trace.
- Added a bounded, error-safe PostHog shutdown for this short-lived script.
- Recorded the integration metadata in `.posthog-wizard-cache/.posthog-ai.json`.

## Verify

1. Ensure `ANTHROPIC_API_KEY`, `POSTHOG_PROJECT_TOKEN`, and `POSTHOG_HOST` are available in the runtime environment. The latter two are configured in `.env`; make sure your execution environment loads that file.
2. Run `pnpm build` and then `pnpm start`.
3. Open [AI Observability Traces](https://us.posthog.com/ai-observability/traces) and inspect the newest trace.

The sample runs two turns in the same `thread_abc` conversation. In PostHog, both turns should share one AI session. Each turn should produce one trace; a turn that uses `get_weather` should contain its Anthropic generations and an `get_weather` tool span under the same trace. The traces should be attributed to the app's existing `userId`.

## Build result

`pnpm build` completed successfully with `tsc --noEmit`.

## Privacy mode

- **Effective setting:** `privacyMode: false` in `src/index.ts` when the `PostHog` client is created, with no per-request override.
- **Effect:** Prompt and completion content are included in the manually captured `$ai_input` and `$ai_output_choices` properties.
- **When to change it:** Enable privacy protections before sending prompts or responses whose sensitive content must not be stored in PostHog.
- **How to change it:** Set `privacyMode: true` on the `PostHog` client in `src/index.ts` and, because these events are manually captured, also remove `$ai_input`, `$ai_output_choices`, `$ai_input_state`, and `$ai_output_state` from the manual capture payloads in that file.
- **What it changes:** Privacy mode excludes `$ai_input` and `$ai_output_choices` from SDK-captured events. It does not retroactively remove stored data or automatically remove arbitrary custom properties and manually captured payloads.
- [AI Observability privacy mode documentation](https://posthog.com/docs/ai-observability/privacy-mode)
