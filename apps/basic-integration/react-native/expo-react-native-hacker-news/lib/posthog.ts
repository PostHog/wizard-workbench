import Constants from "expo-constants";
import PostHog from "posthog-react-native";

const rawProjectToken = Constants.expoConfig?.extra?.posthogProjectToken as
  | string
  | undefined;
const token = rawProjectToken?.trim() || undefined;
const rawHost = Constants.expoConfig?.extra?.posthogHost as string | undefined;
const host = rawHost?.trim() || undefined;

if (!token && __DEV__) {
  console.error(
    "POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured",
  );
}

export const posthog: PostHog | null = token
  ? new PostHog(token, {
      ...(host ? { host } : {}),
      captureAppLifecycleEvents: true,
      logs: {
        serviceName: "hacker-native",
        environment: __DEV__ ? "development" : "production",
      },
      errorTracking: {
        autocapture: {
          uncaughtExceptions: true,
          unhandledRejections: true,
          console: [],
        },
      },
    })
  : null;

if (posthog && __DEV__) {
  posthog.debug(true);
}
