# PostHog AI Observability setup

## Integration

- Selected the `ai-observability-openai-agents` workflow because this Python project uses the `openai-agents` framework. The framework integration preserves agent, handoff, tool, and generation structure.
- Added `posthog~=8.0` to `pyproject.toml` alongside the existing OpenAI Agents dependency.
- Initialized `Posthog` in `main.py` with `POSTHOG_API_KEY` and `POSTHOG_HOST` read from the environment, then registered `posthog.ai.openai_agents.instrument()`.
- Registered `posthog.shutdown()` with `atexit` so this short-lived script can send buffered observations before it exits.
- Saved `POSTHOG_API_KEY` and `POSTHOG_HOST` in the local `.env` file. No credentials were added to source code.

## Trace structure

- Each process run creates one `travel-triage-<uuid>` `group_id`, which PostHog uses as the AI session ID.
- The OpenAI Agents integration automatically emits one trace for the agent run and includes generations, agent spans, the booking-agent handoff, and the `get_flight_price` tool span.
- This sample has no application user ID, so traces remain anonymous. No identity has been fabricated.

## Verification

Static verification passed:

- The manifest declares the PostHog SDK version required by the selected integration.
- `main.py` imports the OpenAI Agents tracing hook, initializes it with environment-backed configuration, passes a session `group_id` through `RunConfig`, and registers shutdown handling.
- Both required PostHog environment variables are present in `.env`.

Delivery is **wired but unverified** because no model call was made during setup. After installing the declared dependencies and providing the application's `OPENAI_API_KEY`, export the `.env` values in your shell and run:

```bash
python3 main.py
```

Then open **AI Observability → Traces** in PostHog and inspect the newest trace. It should contain the triage agent, booking-agent handoff, `get_flight_price` tool span, and LLM generation(s). Running the script again creates a separate session because this sample has no persistent conversation identifier.

## Privacy mode

Privacy mode is explicitly **off** at `main.py:18` through `instrument(client=posthog, privacy_mode=False)`. Prompt and completion content will therefore be captured for the SDK-created AI events.

Enable privacy mode before sending prompts or responses whose sensitive content must not be stored in PostHog. Change that same call to `privacy_mode=True`; this excludes `$ai_input` and `$ai_output_choices` from SDK-captured events, while retaining operational metadata such as model, token counts, cost, latency, and HTTP status. It does not remove previously captured events or arbitrary custom properties.

See [AI Observability privacy mode](https://posthog.com/docs/ai-observability/privacy-mode) for details.
