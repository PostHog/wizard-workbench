import type { StoryType } from "@/constants/stories";

import { posthog } from "@/lib/posthog";

export const posthogLogger = {
  storyFeedLoaded: (storyType: StoryType, storyCount: number) => {
    posthog?.logger.info("story_feed_loaded", {
      story_type: storyType,
      story_count: storyCount,
    });
  },
  storyFeedRequestFailed: (storyType: StoryType, status: number) => {
    posthog?.logger.warn("story_feed_request_failed", {
      story_type: storyType,
      response_status: status,
    });
  },
};
