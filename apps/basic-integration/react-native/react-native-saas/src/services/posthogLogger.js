import { posthog } from '../config/posthog';

export const posthogLog = {
  info(message, attributes) {
    posthog?.logger.info(message, attributes);
  },
  warn(message, attributes) {
    posthog?.logger.warn(message, attributes);
  },
};
