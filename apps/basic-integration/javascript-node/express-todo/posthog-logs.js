const { OTLPLogExporter } = require('@opentelemetry/exporter-logs-otlp-http');
const { resourceFromAttributes } = require('@opentelemetry/resources');
const { BatchLogRecordProcessor, LoggerProvider } = require('@opentelemetry/sdk-logs');

const projectToken = process.env.POSTHOG_PROJECT_TOKEN;
const host = process.env.POSTHOG_HOST;

let posthogExporterLogger = null;
let shutdownPostHogLogs = async () => {};

if (projectToken && host) {
  const provider = new LoggerProvider({
    resource: resourceFromAttributes({
      'service.name': 'express-todo',
    }),
    processors: [
      new BatchLogRecordProcessor(
        new OTLPLogExporter({
          url: `${host.replace(/\/$/, '')}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${projectToken}`,
          },
        })
      ),
    ],
  });

  posthogExporterLogger = provider.getLogger('express-todo.posthog');

  shutdownPostHogLogs = async () => {
    let timeout;

    await Promise.race([
      provider.shutdown(),
      new Promise((resolve) => {
        timeout = setTimeout(resolve, 2500);
      }),
    ])
      .catch(() => {})
      .finally(() => clearTimeout(timeout));
  };
}

module.exports = { posthogExporterLogger, shutdownPostHogLogs };
