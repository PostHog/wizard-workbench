# PostHog AI Observability setup

## Status

**Wired, awaiting dependency installation and a live request for end-to-end verification.** The project uses the Vercel AI SDK (`ai`), so the Vercel AI Observability workflow was selected. Because this app is on Vercel AI SDK v5, the integration uses its supported `experimental_telemetry` interface rather than the v7-only `@ai-sdk/otel` integration.

## Changes made

- Declared the required AI Observability and OpenTelemetry dependencies in `package.json`:
  - `@posthog/ai`
  - `@opentelemetry/resources`
  - `@opentelemetry/sdk-node`
- Added `instrumentation.ts`, which creates a `PostHogSpanProcessor` with the PostHog token and host read only from `POSTHOG_API_KEY` and `POSTHOG_HOST`. It starts the OpenTelemetry SDK before the route makes an AI call.
- Added both environment values to the local `.env` file. No token or host is embedded in application source.
- Enabled Vercel AI v5 telemetry on `POST /api/chat` in `app/api/chat/route.ts`.
  - `threadId` is attached as `$ai_session_id`, grouping multiple turns in one support conversation.
  - `userId` is attached as the PostHog distinct ID.
  - The `support-chat` function ID identifies the agent workload.
  - The Vercel AI SDK captures model calls and tool execution spans. The configured `lookupOrder` tool needs no separate manual span capture.
  - The route flushes the span processor before it returns so serverless request completion does not drop queued spans.
- Wrote the run record at `.posthog-wizard-cache/.posthog-ai.json`.

## Verify in PostHog

After installing dependencies with the workspace's normal pnpm install workflow and running the app, send a request such as:

```http
POST /api/chat
Content-Type: application/json

{
  "question": "Where is my order?",
  "userId": "your-stable-user-id",
  "threadId": "support-thread-001"
}
```

Then open [AI Observability Traces](https://app.posthog.com/ai-observability/traces) and inspect the newest trace:

1. The generation should be attributed to the supplied stable user ID.
2. Calls from the same `threadId` should appear in the same AI session.
3. The trace should include the OpenAI generation and, when the model invokes it, the `lookupOrder` tool span.

Use an opaque `threadId` containing only letters, numbers, or `- _ ~ . @ ( ) ! ' : |`, as required for `$ai_session_id`.

## Verification performed

I ran `pnpm typecheck`, but it could not start because this project has no local `node_modules` directory (`tsc: not found`). The workflow specifies that package installation is performed by the later build/install step, so no package-manager install or lockfile edit was made here. Once dependencies are installed, run:

```bash
pnpm typecheck
pnpm build
```

Do not send a live model request solely for setup verification; use a request with your configured model-provider credentials and confirm the resulting trace in PostHog.

## Privacy mode

Privacy mode is currently **off** at `instrumentation.ts:13` (`privacyMode: false`), so the telemetry path captures prompt and completion content by default. Enable it before handling prompts or responses that must not be stored in PostHog by changing that setting to `privacyMode: true`. Privacy mode excludes SDK-captured inputs and outputs; it does not retroactively remove existing events or arbitrary custom properties.

See the [AI Observability privacy mode documentation](https://posthog.com/docs/ai-observability/privacy-mode) and the [Vercel AI SDK installation guide](https://posthog.com/docs/ai-observability/installation/vercel-ai) for the current behavior and supported configuration.
