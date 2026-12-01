import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { createReactRouterErrorHandler, PostHog } from "posthog-node";

const token = (
  import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN ||
  process.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN
)?.trim();
const host = (
  import.meta.env.VITE_PUBLIC_POSTHOG_HOST ||
  process.env.VITE_PUBLIC_POSTHOG_HOST
)?.trim();

const globalState = globalThis as typeof globalThis & {
  __posthogLogProvider?: LoggerProvider;
  __posthogMissingConfigurationWarned?: boolean;
};

if (
  (!token || !host) &&
  process.env.NODE_ENV !== "production" &&
  !globalState.__posthogMissingConfigurationWarned
) {
  globalState.__posthogMissingConfigurationWarned = true;
  if (!token) {
    console.warn(
      "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
    );
  }
  if (!host) {
    console.warn(
      "VITE_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_HOST is configured",
    );
  }
}

export const posthog =
  token && host
    ? new PostHog(token, {
        host,
        enableExceptionAutocapture: true,
        readPostHogCookie: true,
      })
    : null;

export const handleError = posthog ? createReactRouterErrorHandler(posthog) : undefined;

// This provider is intentionally separate from the application's existing console logging, so only
// log records introduced for PostHog leave the service.
const posthogLogProvider =
  token && host
    ? (globalState.__posthogLogProvider ??= new LoggerProvider({
        resource: resourceFromAttributes({
          "service.name": "rest-explorer-server",
        }),
        processors: [
          new BatchLogRecordProcessor({
            exporter: new OTLPLogExporter({
              url: new URL("/i/v1/logs", host).toString(),
              headers: { Authorization: `Bearer ${token}` },
              timeoutMillis: 3000,
            }),
          }),
        ],
      }))
    : null;

// Get the logger directly from the provider so it remains connected even when the global OTel API
// uses a different package version. Do not attach this exporter to existing application loggers.
export const posthogLogger = posthogLogProvider?.getLogger("rest-explorer.posthog") ?? null;

// A long-running server batches delivery while it serves requests; only flush when Node exits.
process.once("beforeExit", () => {
  void posthog?.shutdown(3000).catch(() => {});
  void posthogLogProvider?.shutdown().catch(() => {});
});
