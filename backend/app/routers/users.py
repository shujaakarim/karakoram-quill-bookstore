from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.deps import require_admin, require_csrf
from app.db.database import get_db
from app.db.models import User
from app.schemas.user import PaginatedUsers
from app.services import user_service

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("", response_model=PaginatedUsers)
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> PaginatedUsers:
    """List registered users with server-side pagination (Admin only)."""
    return user_service.get_paginated_users(
        db, page=page, page_size=page_size, search=search
    )


@router.delete(
    "/{user_id}",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(require_csrf)],
)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
) -> dict[str, str]:
    """Delete a user by ID, preventing self-deletion (Admin only)."""
    user_service.delete_user_by_id(
        db, user_id=user_id, current_admin_id=current_admin.id
    )
    return {"detail": "User deleted successfully"}
