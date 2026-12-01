# PostHog AI Observability setup

## Status

AI Observability is wired for the OpenAI Go SDK using the PostHog OpenTelemetry bridge. The project builds successfully against its existing Go 1.25 target. A live OpenAI request was not run during setup, so ingestion remains to be confirmed after deployment or local execution.

## What changed

- Added the Go OpenTelemetry bridge and SDK dependencies to `go.mod` / `go.sum`:
  - `github.com/posthog/posthog-go/otel/v2`
  - `github.com/posthog/posthog-go/v2` for request-scoped AI identity and session properties
  - OpenTelemetry API and SDK modules
- Configured `main.go` to create a `PostHogSpanProcessor` from `POSTHOG_API_KEY` and `POSTHOG_HOST`, attach it to a tracer provider, and shut the provider down before process exit so buffered spans are flushed.
- Added one root `gen_ai.turn` span per `Conversation.Ask` call. This produces one trace per user turn.
- Added `gen_ai.chat_completion` spans around both OpenAI requests, including provider, model, input messages, output messages, token usage, latency, and failures.
- Added a child `gen_ai.tool.get_weather` span around the existing tool execution. It retains the original weather tool flow and records its arguments and result.
- Applied `Conversation.ThreadID` as `$ai_session_id` and `Conversation.UserID` as `posthog.distinct_id` through the PostHog request context and span attributes. The two sample questions therefore share one AI session while each has its own trace.
- Added `POSTHOG_API_KEY` and `POSTHOG_HOST` to the local `.env` file using the configured project values. No token or ingestion host is hardcoded in Go source.

## Verification

- Confirmed the configured PostHog environment keys are present in `.env`.
- Aligned OpenTelemetry packages with the PostHog bridge's Go 1.25-compatible `v1.46.0` dependency line.
- Ran `go mod tidy -go=1.25.0` to preserve the existing module target.
- Ran `go build ./...` successfully.

### Required follow-up

Export the project environment before executing the sample (or otherwise load the `.env` file in the runtime environment). The Go program reads `POSTHOG_API_KEY` and `POSTHOG_HOST` directly from its process environment.

## How to verify ingestion

After `OPENAI_API_KEY`, `POSTHOG_API_KEY`, and `POSTHOG_HOST` are exported, run the weather assistant. Its existing two-question loop is the smallest validation path.

Open **AI Observability → Traces** and inspect the newest traces. Expected structure:

- One session for `Conversation.ThreadID` (`thread_abc` in the fixture).
- Two traces, one for each `Ask` call.
- The first trace contains an OpenAI generation, the `get_weather` tool span, and a follow-up generation when the model chooses the tool.
- The second trace is in the same session and contains the generation(s) for the second question.
- All spans are attributed to the stable conversation user ID when the application provides one.

No live OpenAI request was made during setup.

## Privacy mode

No privacy mode is configured on the OpenTelemetry bridge in `main.go`; the manually attached `gen_ai.input.messages`, `gen_ai.output.messages`, tool arguments, and tool result attributes are sent so the trace includes prompts and completions. This is the default, content-capturing setup.

Enable a privacy-preserving OpenTelemetry configuration before capturing prompts, outputs, tool arguments, or tool results that must not be stored in PostHog. For the installed bridge version, use its documented OpenTelemetry privacy control and avoid attaching sensitive content attributes. Privacy mode excludes prompt/completion and span input/output content, but retains metadata such as model, provider, token counts, latency, and cost; it does not retroactively remove previously stored events.

See [AI Observability privacy mode](https://posthog.com/docs/ai-observability/privacy-mode).
