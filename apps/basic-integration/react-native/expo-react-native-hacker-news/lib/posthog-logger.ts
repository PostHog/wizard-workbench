import { posthog } from "@/lib/posthog";

type LogAttributes = Record<string, string | number | boolean | null>;

/**
 * Deliberately narrow PostHog log surface: only purpose-written log lines
 * called through this module are exported. Existing application console logs
 * remain local to the device.
 */
export const posthogLogger = {
  info(message: string, attributes: LogAttributes) {
    posthog?.logger.info(message, attributes);
  },
};
