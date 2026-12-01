# Ruby SDK is experimental and not officially supported

`PostHog::MCP` is experimental, is not maintained by the MCP Analytics team, and should not be considered production-ready. Its API and `$mcp_*` events may change in a minor `posthog-ruby` release.

## Changes made

- Declared `posthog-ruby` with the `~> 3.0` constraint in `Gemfile`.
- Created one module-scope `PostHog::Client` using `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` from the environment.
- Directed PostHog SDK logging to stderr so the MCP stdio protocol remains unmodified.
- Wrapped the existing official `MCP::Server` with `PostHog::MCP.instrument` before opening its existing transport.
- Added `at_exit { posthog.shutdown }` to flush queued analytics events.
- Added the provided PostHog credentials to the local `.env` file.
- Preserved the existing tool implementation and transport behavior.

## Files modified or created

- `Gemfile` — added the PostHog Ruby SDK dependency.
- `Gemfile.lock` — locked `posthog-ruby` 3.38.0 and its dependency.
- `server.rb` — added the PostHog client, MCP wrapper, stderr logging, and shutdown flushing.
- `.env` — created with `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST`.
- `.bundle/config` — configured a project-local gem installation path for this environment.
- `posthog-mcp-analytics-report.md` — created this report.

## Verification

`bundle install` completed successfully. `bundle show posthog-ruby` resolves the project-local `posthog-ruby` 3.38.0 installation, and `Gemfile.lock` retains the supported `mcp` 1.8.2 version.

Static verification confirms that the client is created once, credentials are read from environment variables, model capture and conversation IDs remain at their enabled defaults, the server is instrumented before accepting requests, stdout remains reserved for MCP, and queued events are shut down at process exit. The stdio server was not started during verification.

## Manual steps

1. Put `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` in the MCP client's server `env` configuration (or export them before launch). Ruby does not load `.env` automatically in this project.
2. Reconnect the MCP client and call a tool. The server should then emit `$mcp_initialize`, `$mcp_tools_list`, and `$mcp_tool_call` events, with `$exception` on failures.
3. Review the dashboard and event reference at https://posthog.com/docs/mcp-analytics.
