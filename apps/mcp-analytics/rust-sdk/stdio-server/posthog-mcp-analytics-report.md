# PostHog MCP Analytics Setup

**The Rust MCP analytics SDK is experimental and not officially supported.** Its API, options, and `$mcp_*` events may change between releases.

## Changes made

- Added `posthog` with the `mcp` feature; Cargo resolved version `1.10.1`.
- Created one shared PostHog client from `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST`.
- Wrapped the existing `rmcp` `Notes` server with `posthog::mcp::instrument` without changing tool behavior.
- Added `posthog.shutdown().await` after the stdio server stops so queued events are delivered.
- Stored the supplied credentials in the ignored local `.env` file.
- Verified the integration with `cargo build` and `cargo clippy`; both passed.

## Files modified or created

- `Cargo.toml` — added the PostHog dependency and MCP feature.
- `Cargo.lock` — locked `posthog` and its dependencies.
- `src/main.rs` — initialized PostHog, wrapped the server, and added shutdown draining.
- `.env` — created local PostHog environment configuration.
- `.gitignore` — ensures `.env` remains uncommitted.
- `posthog-mcp-analytics-report.md` — this report.

## Manual next steps

- Rust does not load `.env` automatically. Add `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` to the `env` block of the MCP client configuration (or export them before launching the server).
- Connect an MCP client and call `add_note`. The resulting `$mcp_*` events should then appear in PostHog.
- Review the [PostHog MCP analytics documentation](https://posthog.com/docs/mcp-analytics) for dashboards and the event reference.
