"""Acme AI - FastAPI SaaS Application."""

import atexit
import logging
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.templating import Jinja2Templates
from posthog import Posthog
from posthog.integrations.asgi import PosthogASGIMiddleware

from app.config import get_settings
from app.database import init_db
from app.posthog_logs import logger as posthog_logs_logger
from app.routers import auth, generate, pages, api_keys, usage, settings as settings_router

logger = logging.getLogger(__name__)
settings = get_settings()
templates = Jinja2Templates(directory="app/templates")

_posthog_token = (settings.posthog_project_token or "").strip()
_posthog_host = (settings.posthog_host or "").strip()
posthog_client: Optional[Posthog]
if _posthog_token and _posthog_host:
    posthog_client = Posthog(
        _posthog_token,
        host=_posthog_host,
        enable_exception_autocapture=True,
        debug=settings.debug,
    )
    atexit.register(posthog_client.shutdown)
else:
    posthog_client = None
    if settings.debug:
        missing_variable = (
            "POSTHOG_PROJECT_TOKEN" if not _posthog_token else "POSTHOG_HOST"
        )
        logger.warning(
            "%s variable required by PostHog is missing or un-configured, "
            "this causes events to be silently missed. This error stops appearing "
            "once %s is configured",
            missing_variable,
            missing_variable,
        )


posthog_log_provider = None
if _posthog_token and _posthog_host:
    try:
        from opentelemetry.exporter.otlp.proto.http._log_exporter import OTLPLogExporter
        from opentelemetry.sdk._logs import LoggerProvider, LoggingHandler
        from opentelemetry.sdk._logs.export import BatchLogRecordProcessor

        posthog_log_provider = LoggerProvider()
        posthog_log_provider.add_log_record_processor(
            BatchLogRecordProcessor(
                OTLPLogExporter(
                    endpoint=f"{_posthog_host.rstrip('/')}/i/v1/logs",
                    headers={"Authorization": f"Bearer {_posthog_token}"},
                    timeout=1,
                )
            )
        )
        posthog_logs_logger.addHandler(
            LoggingHandler(level=logging.INFO, logger_provider=posthog_log_provider)
        )
        posthog_logs_logger.info(
            "posthog_log_exporter_configured",
            extra={"exporter": "otlp", "signal": "logs"},
        )
    except Exception:
        posthog_log_provider = None
        logger.exception("Unable to configure PostHog log export")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events for startup/shutdown."""
    # Initialize database
    init_db()

    yield

    if posthog_client is not None:
        try:
            posthog_client.flush()
        except Exception:
            logger.exception("Unable to flush PostHog events during shutdown")

    if posthog_log_provider is not None:
        try:
            posthog_log_provider.force_flush(timeout_millis=1000)
            posthog_log_provider.shutdown()
        except Exception:
            logger.exception("Unable to flush PostHog logs during shutdown")


app = FastAPI(
    title=settings.app_name,
    description="AI content generation platform",
    lifespan=lifespan,
)
app.state.posthog = posthog_client

if posthog_client is not None:
    app.add_middleware(PosthogASGIMiddleware, client=posthog_client)

# Include routers
app.include_router(auth.router)
app.include_router(generate.router)
app.include_router(pages.router)
app.include_router(api_keys.router)
app.include_router(usage.router)
app.include_router(settings_router.router)


@app.exception_handler(404)
async def not_found_handler(request: Request, exc):
    """Handle 404 errors."""
    if request.url.path.startswith("/api/"):
        return JSONResponse({"error": "Not found"}, status_code=404)
    return templates.TemplateResponse(request, "404.html", status_code=404)


@app.exception_handler(500)
async def internal_error_handler(request: Request, exc):
    """Handle 500 errors."""
    if request.url.path.startswith("/api/"):
        return JSONResponse({"error": "Internal server error"}, status_code=500)
    return templates.TemplateResponse(request, "500.html", status_code=500)
