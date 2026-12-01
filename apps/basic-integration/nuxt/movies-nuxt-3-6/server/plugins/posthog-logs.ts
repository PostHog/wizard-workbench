import { emitPostHogServerLog, initializePostHogLogger, shutdownPostHogLogger } from '~/server/utils/posthog-logs'

export default defineNitroPlugin((nitroApp) => {
  if (!initializePostHogLogger())
    return

  emitPostHogServerLog('posthog_log_exporter_initialized', {
    log_source: 'posthog_integration',
  })

  nitroApp.hooks.hook('close', () => shutdownPostHogLogger().catch(() => {}))
})
