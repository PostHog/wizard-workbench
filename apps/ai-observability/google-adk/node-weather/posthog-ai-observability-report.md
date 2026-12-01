# PostHog AI Observability setup

> ⚠️ **Needs your attention**
> - Run `pnpm start` with your existing Google model credentials to send a real two-turn weather conversation, then confirm the resulting trace in **AI Observability → Traces**.

## Integration

- Selected the `ai-observability-google-adk` workflow because `package.json` declares `@google/adk`; this framework takes precedence over the model provider it uses.
- Added `@posthog/ai` and `posthog-node` to `package.json` with the integration's pinned major versions. The existing Google ADK and Zod dependencies were unchanged.
- Registered `PostHogADKPlugin` on the existing ADK `Runner` in `src/index.ts`. The plugin captures the ADK run hierarchy automatically: one trace per `runner.runAsync()` invocation, agent and tool spans, and model generations.
- The existing `sessionId` (`thread_abc`) groups both questions as one AI Observability session. The ADK `userId` (`user_123`) becomes the distinct ID. The existing `FunctionTool` is captured automatically by the ADK plugin, so no manual `$ai_span` events were added.
- The PostHog client reads `POSTHOG_API_KEY` and `POSTHOG_HOST` from the environment. Both are already configured in `.env`; no credentials were written to source control. Added `.env.example` containing only the variable names.
- When either PostHog setting is absent, the server warns outside production and leaves the agent runnable; production is a no-op. The client shuts down with a bounded, handled wait when the script exits so queued observability events can flush without changing application failures.

## Privacy mode

`src/index.ts` creates `PostHogADKPlugin` with `privacyMode: false`. This preserves the AI input and output content that the ADK plugin captures, matching the default requested integration behavior.

Before sending prompts, completions, tool inputs, or tool outputs that must not be stored in PostHog, change that option to `privacyMode: true`. Privacy mode excludes SDK-captured prompts and output choices; it does not retroactively remove prior events or automatically redact arbitrary custom properties. See [AI Observability privacy mode](https://posthog.com/docs/ai-observability/privacy-mode).

## Verification

The declared dependencies were installed with `pnpm install`, and `pnpm build` completed successfully. Static review also confirms that the PostHog client and ADK plugin are imported and that the plugin is registered on the existing runner.

Run `pnpm start` with Google model credentials. The script creates one ADK session and asks two weather questions. In **AI Observability → Traces**, verify:

1. both invocations share one AI session;
2. each question produces one trace;
3. each trace includes the agent span, one or more generations, and a `get_weather` tool span when the agent selects the tool; and
4. the trace is attributed to the ADK user ID.

The integration is built successfully but not yet verified against a live model run.
