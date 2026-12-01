# PostHog AI Observability setup

> ⚠️ **Needs your attention**
> - Configure `GROQ_API_KEY` before running the chat. It was not present in the local environment.
> - Trigger the two-turn CLI conversation and confirm the resulting trace tree in PostHog.
> - `pnpm install` reported that the installed `@posthog/ai` release expects OpenAI 6.x or 7.x while this application intentionally remains on OpenAI 4.x. The TypeScript build passes; validate the wrapped client on a real Groq request before deployment.

## What was wired

- Selected the **Groq Node** workflow because the application uses the Node `openai` SDK with Groq's `baseURL` gateway override.
- Declared `@posthog/ai` 8.x and `posthog-node` 6.x in `package.json`; the existing OpenAI SDK version remains unchanged.
- Replaced the SDK client in `src/index.ts` with PostHog's OpenAI-compatible wrapper while retaining Groq's base URL.
- Created the PostHog server client from `POSTHOG_API_KEY` and `POSTHOG_HOST` environment variables. The supplied public project token and US ingestion host were saved to `.env`, not source code.
- Set `$ai_provider` to `groq` on every model call so costs and provider attribution are not reported as OpenAI.

## Trace structure

The application already has the required scopes:

- **Session:** `Thread.threadId`, which groups the whole conversation.
- **Turn / trace:** a single UUID is created in `Thread.ask()` and passed to every model call in that turn.
- **Person:** `Thread.userId` is passed as `posthogDistinctId`.
- **Tools:** none are registered. `moderate()` remains a local guard and deliberately has no `$ai_span` capture.

The first `ask()` call produces one generation in one trace. The second call produces the `condense()` and `reply()` generations under the same new trace, while both traces remain in the same AI session.

The CLI now shuts down the PostHog client after completion so buffered AI events can be delivered before the process exits.

## Verification

Status: **build verified; delivery unverified**.

Dependencies are installed and `pnpm build` completed successfully. Do not run the model until `GROQ_API_KEY` is configured. To validate delivery, run:

```bash
pnpm start
```

Do not run the model until `GROQ_API_KEY` is configured. The sample invocation runs two turns for one thread. Then open **AI Observability → Traces** in PostHog and inspect the latest session. Confirm:

1. The two turns share one `$ai_session_id`.
2. The first trace has one generation.
3. The second trace has both `condense` and `reply` generations under the same trace ID.
4. The identified person is the application's stable user ID.
5. The provider is `groq`, not `openai`.

## Privacy mode

Privacy mode is explicitly **off** in `src/index.ts` through `privacyMode: false`. This preserves prompt and completion fields (`$ai_input` and `$ai_output_choices`) for SDK-captured generations.

Before sending prompts or responses whose sensitive content must not be stored in PostHog, change that option to `privacyMode: true` for all calls, or add `posthogPrivacyMode: true` to an individual model request. Privacy mode removes SDK-captured inputs and output choices; it does not retroactively change stored events or automatically remove arbitrary custom properties. See [AI Observability privacy mode](https://posthog.com/docs/ai-observability/privacy-mode).
