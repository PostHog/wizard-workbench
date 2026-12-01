# PostHog MCP Analytics Setup Report

## Changes made

- Detected a Python MCP 2.x STDIO server using `MCPServer` and selected the P1 `instrument()` wrapper path.
- Added the bounded `posthog>=8,<9` dependency and resolved `posthog` 8.7.0 with uv.
- Created one module-scope `Posthog` client from `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST`.
- Wrapped the existing MCP server with `instrument(server, posthog)` before tool registration, preserving the existing tool behavior.
- Added STDIO-safe shutdown handling so queued analytics are drained on normal exit and SIGTERM.
- Configured the project token and host in `.env`.
- Verified the uv lockfile and environment are synchronized with `uv sync --check`.

## Files modified or created

- `server.py` — PostHog client initialization, MCP instrumentation, and graceful shutdown.
- `pyproject.toml` — PostHog Python SDK dependency.
- `uv.lock` — resolved dependency versions, including `posthog` 8.7.0.
- `.env` — `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` configuration.
- `posthog-mcp-analytics-report.md` — this report.

## Manual next steps

1. Add `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` to the `env` block of the MCP client's server configuration. Python does not load `.env` automatically, and MCP clients may launch the server from another directory.
2. Restart or reconnect the MCP client, then call a tool. The server will begin sending `$mcp_*` events such as `$mcp_tool_call` to PostHog.
3. Review the MCP analytics dashboard and event reference at https://posthog.com/docs/mcp-analytics.

The Python MCP analytics SDK is beta and may include breaking changes in minor releases.
