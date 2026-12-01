import { dev } from "$app/environment"
import { env } from "$env/dynamic/public"
import type { HandleClientError } from "@sveltejs/kit"
import posthog from "posthog-js"

export async function init() {
  const token = env.PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()

  if (!token) {
    if (dev) {
      console.error(
        "PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      )
    }
    return
  }

  posthog.init(token, {
    api_host: env.PUBLIC_POSTHOG_HOST,
    capture_exceptions: true,
    tracing_headers: [window.location.hostname],
  })
}

export const handleError: HandleClientError = ({ error, status }) => {
  if (status !== 404 && env.PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()) {
    posthog.captureException(error)
  }
}
