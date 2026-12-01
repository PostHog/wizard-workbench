"""Dedicated logger whose records are eligible for PostHog log export."""

import logging

logger = logging.getLogger("app.posthog_logs")
logger.setLevel(logging.INFO)
logger.propagate = False
