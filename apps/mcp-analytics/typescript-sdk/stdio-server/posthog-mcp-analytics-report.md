# PostHog MCP Analytics Setup

## Changes made

- Detected a TypeScript STDIO MCP server using the official `@modelcontextprotocol/sdk` v1 API and used the official-server wrapper path.
- Installed and pinned `@posthog/mcp` 1.10.0 and `posthog-node` 6.2.2.
- Created one module-scope PostHog client using `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST`.
- Wrapped the existing `McpServer` with `instrument(server, posthog)` immediately after construction. Existing tools and handlers were left unchanged.
- Kept the MCP analytics defaults enabled, including agent intent, calling-model capture, conversation IDs, initialization/list events, and exception autocapture.
- Added graceful PostHog shutdown for `SIGTERM` and closed STDIN so queued STDIO events are flushed.
- Updated the start command to load `.env` when present without writing anything to the STDIO protocol channel.
- Added the supplied project token and ingestion host to the local `.env` file.

The TypeScript MCP analytics SDK is currently beta and may include breaking changes in minor releases.

## Files modified or created

- `package.json` — pinned analytics dependencies and updated the start command.
- `src/index.ts` — initialized PostHog, wrapped the server, and added shutdown flushing.
- `.env` — created with `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST`.
- `posthog-mcp-analytics-report.md` — this report.

## Verification

- `pnpm build` completed successfully (`tsc --noEmit`).
- Static review confirmed there are no options disabling model capture or conversation IDs, and no new STDOUT writes were added.

## Manual next steps

1. If the MCP client starts this server with `pnpm start`, the start script loads `.env` automatically. If it launches the entry point another way or from another directory, copy `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` into that MCP client's server `env` configuration.
2. Restart or reconnect the MCP client, then call any server tool. PostHog will begin receiving `$mcp_*` events, including `$mcp_tool_call`.
3. Use the [PostHog MCP analytics documentation](https://posthog.com/docs/mcp-analytics) for the dashboard and event reference.
