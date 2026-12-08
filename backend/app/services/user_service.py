import math
from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.db.models import User
from app.schemas.user import PaginatedUsers


def get_paginated_users(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None = None,
) -> PaginatedUsers:
    """Return a paginated, searchable list of registered users."""
    stmt = select(User)
    count_stmt = select(func.count(User.id))

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        cond = or_(User.full_name.ilike(pattern), User.email.ilike(pattern))
        stmt = stmt.where(cond)
        count_stmt = count_stmt.where(cond)

    total = db.scalar(count_stmt) or 0
    total_pages = math.ceil(total / page_size) if total > 0 else 0
    offset = (page - 1) * page_size

    items = list(
        db.scalars(
            stmt.order_by(User.created_at.desc(), User.id.desc())
            .offset(offset)
            .limit(page_size)
        ).all()
    )

    return PaginatedUsers(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def delete_user_by_id(db: Session, *, user_id: int, current_admin_id: int) -> None:
    """Delete a user account while preventing admin self-deletion."""
    if user_id == current_admin_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own active administrator account",
        )

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    db.delete(user)
    db.commit()
