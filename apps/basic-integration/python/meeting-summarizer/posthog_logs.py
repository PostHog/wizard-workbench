"""Isolated OpenTelemetry log export for purpose-written PostHog logs."""

import logging
import os

from opentelemetry.exporter.otlp.proto.http._log_exporter import OTLPLogExporter
from opentelemetry.sdk._logs import LoggerProvider, LoggingHandler
from opentelemetry.sdk._logs.export import BatchLogRecordProcessor


posthog_log_logger = logging.getLogger("posthog.logs.meeting_summarizer")
posthog_log_logger.setLevel(logging.INFO)
posthog_log_logger.propagate = False
_logger_provider = None


def initialize_posthog_logs():
    """Configure a dedicated logger without exporting the app's existing logs."""
    global _logger_provider

    project_token = (os.getenv("POSTHOG_PROJECT_TOKEN") or "").strip()
    posthog_host = (os.getenv("POSTHOG_HOST") or "").strip()

    if not project_token or not posthog_host:
        environment = os.getenv("ENV", os.getenv("PYTHON_ENV", "development")).lower()
        if environment != "production":
            missing_variable = "POSTHOG_PROJECT_TOKEN" if not project_token else "POSTHOG_HOST"
            logging.warning(
                "%s variable required by PostHog is missing or un-configured, "
                "this causes events to be silently missed. This error stops appearing once %s is configured",
                missing_variable,
                missing_variable,
            )
        return False

    try:
        logger_provider = LoggerProvider()
        logger_provider.add_log_record_processor(
            BatchLogRecordProcessor(
                OTLPLogExporter(
                    endpoint=f"{posthog_host.rstrip('/')}/i/v1/logs",
                    headers={"Authorization": f"Bearer {project_token}"},
                    timeout=3,
                )
            )
        )

        posthog_log_logger.addHandler(LoggingHandler(logger_provider=logger_provider))
        _logger_provider = logger_provider
        return True
    except Exception:
        logging.exception("Failed to configure PostHog log export")
        return False


def shutdown_posthog_logs():
    """Flush the dedicated exporter during server shutdown without raising."""
    if not _logger_provider:
        return

    try:
        _logger_provider.shutdown(timeout_millis=3000)
    except Exception:
        logging.exception("Failed to shut down PostHog log export")
