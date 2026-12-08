from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import (
    ACCESS_COOKIE_NAME,
    CSRF_COOKIE_NAME,
    get_current_user,
    require_csrf,
)
from app.core.security import (
    create_access_token,
    generate_csrf_token,
    hash_password,
    login_rate_limiter,
    verify_password,
)
from app.db.database import get_db
from app.db.models import User
from app.schemas.auth import LoginRequest, SignupRequest
from app.schemas.user import UserOut

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _set_auth_cookies(response: Response, user: User) -> None:
    """Attach HttpOnly JWT cookie and readable CSRF cookie."""
    token = create_access_token(user_id=user.id, role=user.role)
    csrf_token = generate_csrf_token()
    max_age = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60

    samesite_policy = "none" if settings.is_production else "lax"

    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.is_production,
        samesite=samesite_policy,
        path="/",
        max_age=max_age,
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        secure=settings.is_production,
        samesite=samesite_policy,
        path="/",
        max_age=max_age,
    )


def _clear_auth_cookies(response: Response) -> None:
    """Clear authentication and CSRF cookies with matching attributes."""
    samesite_policy = "none" if settings.is_production else "lax"
    response.delete_cookie(
        key=ACCESS_COOKIE_NAME,
        path="/",
        httponly=True,
        secure=settings.is_production,
        samesite=samesite_policy,
    )
    response.delete_cookie(
        key=CSRF_COOKIE_NAME,
        path="/",
        httponly=False,
        secure=settings.is_production,
        samesite=samesite_policy,
    )


@router.post("/signup", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def signup(
    payload: SignupRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> User:
    """Register a new customer account (never allows self-assigned admin role)."""
    existing = db.scalar(
        select(User).where(func.lower(User.email) == payload.email)
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="customer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    _set_auth_cookies(response, user)
    return user


@router.post("/login", response_model=UserOut)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> User:
    """Authenticate an existing user and issue HttpOnly JWT + CSRF cookies."""
    client_host = request.client.host if request.client else "unknown"
    rate_key = f"{client_host}:{payload.email}"

    if login_rate_limiter.is_limited(rate_key):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please wait a minute and try again.",
        )

    user = db.scalar(select(User).where(func.lower(User.email) == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        login_rate_limiter.record_failure(rate_key)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    login_rate_limiter.reset(rate_key)
    _set_auth_cookies(response, user)
    return user


@router.get("/me", response_model=UserOut)
def get_me(
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
) -> User:
    """Return the currently authenticated user's public profile."""
    if not request.cookies.get(CSRF_COOKIE_NAME):
        samesite_policy = "none" if settings.is_production else "lax"
        response.set_cookie(
            key=CSRF_COOKIE_NAME,
            value=generate_csrf_token(),
            httponly=False,
            secure=settings.is_production,
            samesite=samesite_policy,
            path="/",
            max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        )
    return current_user


@router.post("/logout", dependencies=[Depends(require_csrf)])
def logout(
    response: Response,
    current_user: User = Depends(get_current_user),
) -> dict[str, str]:
    """Log out the current user by clearing authentication cookies."""
    _clear_auth_cookies(response)
    return {"detail": "Logged out successfully"}
