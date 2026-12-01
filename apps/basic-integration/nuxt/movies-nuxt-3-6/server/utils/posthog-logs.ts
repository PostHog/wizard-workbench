import type { Logger } from '@opentelemetry/api-logs'
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http'
import { resourceFromAttributes } from '@opentelemetry/resources'
import { BatchLogRecordProcessor, LoggerProvider } from '@opentelemetry/sdk-logs'

let logger: Logger | null = null
let shutdownLogger: (() => Promise<void>) | null = null
let hasWarnedMissingConfig = false

export function initializePostHogLogger(): Logger | null {
  if (logger)
    return logger

  const runtimeConfig = useRuntimeConfig()
  const rawToken = runtimeConfig.public.posthog?.publicKey
  const token = typeof rawToken === 'string' && rawToken.trim() ? rawToken.trim() : undefined
  const rawHost = runtimeConfig.public.posthog?.host
  const host = typeof rawHost === 'string' && rawHost.trim() ? rawHost.trim() : undefined

  if (!token || !host) {
    if (process.env.NODE_ENV !== 'production' && !hasWarnedMissingConfig) {
      hasWarnedMissingConfig = true
      const missingVariable = !token
        ? 'NUXT_PUBLIC_POSTHOG_PROJECT_TOKEN'
        : 'NUXT_PUBLIC_POSTHOG_HOST'
      console.warn(`${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`)
    }
    return null
  }

  const provider = new LoggerProvider({
    resource: resourceFromAttributes({
      'service.name': 'nuxt-movies',
    }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/+$/, '')}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
          },
          timeoutMillis: 3000,
        }),
      }),
    ],
  })

  logger = provider.getLogger('posthog.nuxt.movies')
  shutdownLogger = () => provider.shutdown()
  return logger
}

export function emitPostHogServerLog(body: string, attributes: Record<string, string>): void {
  initializePostHogLogger()?.emit({
    severityText: 'INFO',
    body,
    attributes,
  })
}

export async function shutdownPostHogLogger(): Promise<void> {
  await shutdownLogger?.()
}
