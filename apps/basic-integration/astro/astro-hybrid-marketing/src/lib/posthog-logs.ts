import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { BatchLogRecordProcessor, LoggerProvider } from '@opentelemetry/sdk-logs';

let posthogLogger: ReturnType<LoggerProvider['getLogger']> | null = null;
let logProvider: LoggerProvider | null = null;
let hasWarnedMissingConfiguration = false;
let hasRegisteredShutdown = false;

function warnMissingConfiguration(variable: string): void {
  if (!import.meta.env.PROD && !hasWarnedMissingConfiguration) {
    hasWarnedMissingConfiguration = true;
    console.warn(
      `${variable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${variable} is configured`,
    );
  }
}

export function getPostHogLogLogger() {
  if (posthogLogger) return posthogLogger;

  const token = import.meta.env.PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!token) {
    warnMissingConfiguration('PUBLIC_POSTHOG_PROJECT_TOKEN');
    return null;
  }

  const host = import.meta.env.PUBLIC_POSTHOG_HOST?.trim();
  if (!host) {
    warnMissingConfiguration('PUBLIC_POSTHOG_HOST');
    return null;
  }

  logProvider = new LoggerProvider({
    resource: resourceFromAttributes({
      'service.name': 'astro-hybrid-marketing-server',
      'deployment.environment': import.meta.env.MODE,
    }),
    processors: [
      new BatchLogRecordProcessor(
        new OTLPLogExporter({
          url: `${host.replace(/\/$/, '')}/i/v1/logs`,
          headers: { Authorization: `Bearer ${token}` },
        }),
      ),
    ],
  });
  posthogLogger = logProvider.getLogger('posthog-contact-route');

  if (!hasRegisteredShutdown) {
    hasRegisteredShutdown = true;
    const shutdown = () => {
      void logProvider?.shutdown().catch(() => {});
    };
    process.once('SIGTERM', shutdown);
    process.once('SIGINT', shutdown);
  }

  return posthogLogger;
}
