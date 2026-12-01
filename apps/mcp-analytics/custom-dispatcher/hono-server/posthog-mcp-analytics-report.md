# PostHog MCP Analytics Setup Report

## Changes made

- Detected a TypeScript Hono custom MCP JSON-RPC dispatcher and used the custom-dispatcher `PostHogMCP` integration path.
- Installed and pinned `@posthog/mcp` 1.10.0 and `posthog-node` 6.2.1. The TypeScript MCP analytics SDK is currently beta.
- Created one module-scope `PostHogMCP` client using `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST`.
- Added analytics preparation and capture for `initialize`, `tools/list`, successful `tools/call` requests, and failed `tools/call` requests.
- Preserved the existing tool handlers and JSON-RPC behavior while dispatching SDK-prepared arguments and returning SDK-prepared results for intent, model, session, and conversation correlation.
- Added HTTP protocol/session/client-header propagation and a bounded SIGTERM shutdown flush.
- Configured the provided PostHog project token and host in the ignored local `.env` file, and updated the start script to load that file when present.

## Files modified or created

- `src/index.ts` — MCP analytics initialization, capture calls, correlation metadata, and shutdown handling.
- `package.json` — pinned dependencies and optional `.env` loading in the start script.
- `pnpm-lock.yaml` — resolved dependency lockfile.
- `.env` — local `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` values; the file is ignored by source control.
- `posthog-mcp-analytics-report.md` — this report.

## Verification

- `pnpm build` passes (`tsc --noEmit`).
- Static checks confirmed that model capture and conversation IDs remain enabled and tool handlers receive prepared arguments.

## Manual next steps

1. In deployment or an MCP client configuration, provide `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` as runtime environment variables rather than relying on the local `.env` file.
2. Send an MCP `initialize` request where applicable, list tools, and call a tool. The server will then emit `$mcp_initialize`, `$mcp_tools_list`, `$mcp_tool_call`, and `$exception` for failed calls.
3. Review the events and dashboard guidance at https://posthog.com/docs/mcp-analytics.
