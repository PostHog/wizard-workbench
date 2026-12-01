import posthog from 'posthog-js'

export const posthogLogger = {
  mediaSearchCompleted(resultCount) {
    posthog.logger.info('media_search_completed', { result_count: resultCount })
  },

  mediaSearchFailed() {
    posthog.logger.error('media_search_failed', { operation: 'media_search' })
  },
}
