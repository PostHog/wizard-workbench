import Config from 'react-native-config';

export const posthogProjectToken = Config.POSTHOG_PROJECT_TOKEN?.trim();
export const posthogHost = Config.POSTHOG_HOST?.trim();

if (!posthogProjectToken && __DEV__) {
  console.error(
    'POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured',
  );
}

if (!posthogHost && __DEV__) {
  console.error(
    'POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_HOST is configured',
  );
}

export const isPostHogConfigured = Boolean(posthogProjectToken && posthogHost);
