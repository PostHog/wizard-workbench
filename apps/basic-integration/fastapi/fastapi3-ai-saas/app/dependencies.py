"""Authentication dependencies for FastAPI."""

import logging
from typing import Annotated, Optional

from fastapi import Cookie, Depends, HTTPException, Request, status
from posthog import identify_context
from itsdangerous import BadSignature, URLSafeSerializer
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import User

logger = logging.getLogger(__name__)
settings = get_settings()
serializer = URLSafeSerializer(settings.secret_key)


def identify_user(
    request: Request, user: User, *, set_person_properties: bool = False
) -> None:
    """Bind the authenticated user to the active ASGI request context."""
    posthog_client = getattr(request.app.state, "posthog", None)
    if posthog_client is None:
        return

    try:
        identify_context(str(user.id))
        if set_person_properties:
            posthog_client.set(
                distinct_id=str(user.id),
                properties={"email": user.email, "credits": user.credits},
            )
    except Exception:
        logger.exception("Unable to identify the authenticated user in PostHog")


def get_session_user_id(session_token: Annotated[Optional[str], Cookie()] = None) -> Optional[int]:
    """Extract user ID from session cookie."""
    if not session_token:
        return None
    try:
        data = serializer.loads(session_token)
        return data.get("user_id")
    except BadSignature:
        return None


def get_current_user(
    request: Request,
    db: Annotated[Session, Depends(get_db)],
    user_id: Annotated[Optional[int], Depends(get_session_user_id)],
) -> Optional[User]:
    """Get the current authenticated user and identify the request context."""
    if user_id is None:
        return None

    user = User.get_by_id(db, user_id)
    if user is not None:
        identify_user(request, user)
    return user


def require_auth(
    current_user: Annotated[Optional[User], Depends(get_current_user)],
) -> User:
    """Require authentication - raises 401 if not authenticated."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    return current_user


def create_session_token(user_id: int) -> str:
    """Create a signed session token for the user."""
    return serializer.dumps({"user_id": user_id})


# Type aliases for cleaner dependency injection
CurrentUser = Annotated[Optional[User], Depends(get_current_user)]
RequiredUser = Annotated[User, Depends(require_auth)]
DbSession = Annotated[Session, Depends(get_db)]
