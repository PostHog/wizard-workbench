"""Shared PostHog client for the meeting summarizer server."""

import atexit
import logging
import os

from dotenv import load_dotenv
from posthog import Posthog

load_dotenv()


def initialize_posthog():
    """Create the process-wide PostHog client when it is configured."""
    project_token = (os.getenv("POSTHOG_PROJECT_TOKEN") or "").strip()

    if not project_token:
        environment = os.getenv("ENV", os.getenv("PYTHON_ENV", "development")).lower()
        if environment != "production":
            logging.warning(
                "POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, "
                "this causes events to be silently missed. This error stops appearing once "
                "POSTHOG_PROJECT_TOKEN is configured"
            )
        return None

    client = Posthog(
        project_token,
        host=os.getenv("POSTHOG_HOST"),
        enable_exception_autocapture=True,
    )
    atexit.register(client.shutdown)
    return client


posthog_client = initialize_posthog()
