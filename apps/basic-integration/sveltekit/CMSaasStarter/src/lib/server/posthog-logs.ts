import { getPostHogClient } from "$lib/server/posthog"

// This logger writes only the purpose-built server outcomes added by this integration.
export function getPostHogLogger() {
  return getPostHogClient()?.logger
}
