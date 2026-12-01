# PostHog MCP Analytics Setup

## Changes made

- Detected a Go 1.25 stdio MCP server built on the official `github.com/modelcontextprotocol/go-sdk` and used the supported server-wrapper path.
- Installed the beta `posthogmcpsdk/v2` and matching `posthog-go/v2` dependencies at v2.7.1.
- Created one process-scoped PostHog client using `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` from the environment.
- Wrapped the existing server with `posthogmcpsdk.Instrument` before tool registration, preserving the existing `add_note` tool and stdio transport behavior.
- Added server metadata and ensured queued analytics events flush on normal shutdown and before the existing fatal server-exit path.
- Configured the supplied project token and ingestion host in a local `.env` file.
- Verified the integration with `go fmt ./...`, `go build -o /dev/null ./...`, and `go vet ./...`; all completed successfully.

## Files modified or created

- `main.go` — PostHog client initialization, MCP instrumentation, and shutdown flushing.
- `go.mod` — direct PostHog MCP SDK and Go client dependencies.
- `go.sum` — dependency checksums.
- `.env` — local PostHog environment configuration.
- `posthog-mcp-analytics-report.md` — this report.

## Manual next steps

1. Add `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` to the MCP server's `env` configuration (or export them before launch). Go does not automatically load `.env`, especially when an MCP client starts the server from another directory.
2. Keep `.env` out of version control.
3. Restart or reconnect the MCP client and call `add_note`. The server will then begin sending `$mcp_*` analytics events to PostHog.
4. The project remains on go-sdk v1.6.1. Upgrade to v1.8.0 or later only if the server needs the MCP `2026-07-28` protocol revision and `input_required` rounds.

The Go MCP analytics SDK is currently beta and may include breaking changes in minor releases. See the [PostHog MCP analytics documentation](https://posthog.com/docs/mcp-analytics) for dashboards and the event reference.
