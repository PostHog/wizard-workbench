import { env } from "$env/dynamic/public"
import { PostHog } from "posthog-node"

let posthogClient: PostHog | null = null
let hasWarnedMissingPostHogToken = false

export function getPostHogClient(): PostHog | null {
  const token = env.PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()

  if (!token) {
    if (!import.meta.env.PROD && !hasWarnedMissingPostHogToken) {
      hasWarnedMissingPostHogToken = true
      console.warn(
        "PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      )
    }
    return null
  }

  if (!posthogClient) {
    const host = env.PUBLIC_POSTHOG_HOST?.trim()
    posthogClient = new PostHog(token, {
      ...(host ? { host } : {}),
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 2000,
      fetchRetryCount: 0,
      enableExceptionAutocapture: true,
      logs: { serviceName: "cmsaasstarter-sveltekit" },
    })
  }

  return posthogClient
}
