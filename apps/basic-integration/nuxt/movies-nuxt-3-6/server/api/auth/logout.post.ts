import { emitPostHogServerLog } from '~/server/utils/posthog-logs'

export default defineEventHandler(async (event) => {
  deleteCookie(event, 'auth-user')
  emitPostHogServerLog('auth_logout_completed', {
    api_route: 'auth_logout',
  })
  return { success: true }
})
