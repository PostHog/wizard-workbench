import { PostHog } from 'posthog-node'

let posthogLogClient: PostHog | null = null
let hasWarnedMissingConfiguration = false
let hasRegisteredShutdownHandlers = false

function getPostHogLogConfiguration() {
  const rawToken =
    process.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN ??
    import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN
  const rawHost =
    process.env.VITE_PUBLIC_POSTHOG_HOST ?? import.meta.env.VITE_PUBLIC_POSTHOG_HOST
  const token = typeof rawToken === 'string' && rawToken.trim() ? rawToken.trim() : undefined
  const host = typeof rawHost === 'string' && rawHost.trim() ? rawHost.trim() : undefined

  return { token, host }
}

function warnAboutMissingConfiguration(variableName: string) {
  if (
    !import.meta.env.PROD &&
    process.env.NODE_ENV !== 'production' &&
    !hasWarnedMissingConfiguration
  ) {
    hasWarnedMissingConfiguration = true
    console.warn(
      `${variableName} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${variableName} is configured`,
    )
  }
}

function registerShutdownHandlers() {
  if (hasRegisteredShutdownHandlers) return
  hasRegisteredShutdownHandlers = true

  const shutdown = () => {
    void posthogLogClient?.shutdown(3000).catch(() => {})
  }

  process.once('SIGTERM', shutdown)
  process.once('SIGINT', shutdown)
}

export function getPostHogLogClient(): PostHog | null {
  const { token, host } = getPostHogLogConfiguration()

  if (!token || !host) {
    warnAboutMissingConfiguration(
      !token ? 'VITE_PUBLIC_POSTHOG_PROJECT_TOKEN' : 'VITE_PUBLIC_POSTHOG_HOST',
    )
    return null
  }

  if (!posthogLogClient) {
    posthogLogClient = new PostHog(token, {
      host,
      logs: {
        serviceName: 'tanstack-start-example-basic',
      },
    })
    registerShutdownHandlers()
  }

  return posthogLogClient
}
