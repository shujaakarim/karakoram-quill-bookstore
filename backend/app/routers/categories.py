from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.deps import require_admin, require_csrf
from app.db.database import get_db
from app.db.models import Category, User
from app.schemas.category import CategoryCreate, CategoryOut, CategoryUpdate
from app.services import category_service

router = APIRouter(prefix="/api/categories", tags=["Categories"])


@router.get("", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)) -> list[Category]:
    """Return all book categories ordered alphabetically."""
    return category_service.list_all_categories(db)


@router.post(
    "",
    response_model=CategoryOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Category:
    """Create a new category (Admin only)."""
    return category_service.create_category(db, payload)


@router.put(
    "/{category_id}",
    response_model=CategoryOut,
    dependencies=[Depends(require_csrf)],
)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Category:
    """Update an existing category (Admin only)."""
    return category_service.update_category(db, category_id, payload)


@router.delete(
    "/{category_id}",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(require_csrf)],
)
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> dict[str, str]:
    """Delete a category without deleting its products (sets category_id to NULL)."""
    category_service.delete_category(db, category_id)
    return {"detail": "Category deleted successfully"}
