import Constants from 'expo-constants'
import PostHog from 'posthog-react-native'

const rawProjectToken = Constants.expoConfig?.extra?.posthogProjectToken as string | undefined
const projectToken = rawProjectToken?.trim() || undefined
const rawHost = Constants.expoConfig?.extra?.posthogHost as string | undefined
const host = rawHost?.trim() || undefined

if (!projectToken && __DEV__) {
  console.error(
    'POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured'
  )
}

if (!host && __DEV__) {
  console.error(
    'POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_HOST is configured'
  )
}

/** Global PostHog client for Expo, or null when its build-time configuration is absent. */
export const posthog: PostHog | null =
  projectToken && host
    ? new PostHog(projectToken, {
        host,
        captureAppLifecycleEvents: true,
        logs: {
          serviceName: 'hacker-native',
          serviceVersion: Constants.expoConfig?.version,
          environment: __DEV__ ? 'development' : 'production',
        },
        errorTracking: {
          autocapture: {
            uncaughtExceptions: true,
            unhandledRejections: true,
            console: [],
          },
        },
      })
    : null
