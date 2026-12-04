import { posthog } from './posthog';

function info(message, attributes) {
  try {
    posthog?.logger.info(message, attributes);
  } catch {
    // Logging must not interrupt the app's own successful workflows.
  }
}

export const posthogLogger = {
  info,
};
