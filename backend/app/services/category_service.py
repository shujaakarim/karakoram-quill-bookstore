from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Category
from app.schemas.category import CategoryCreate, CategoryUpdate


def list_all_categories(db: Session) -> list[Category]:
    """Return all categories ordered alphabetically."""
    return list(db.scalars(select(Category).order_by(Category.name.asc(), Category.id.asc())).all())


def create_category(db: Session, payload: CategoryCreate) -> Category:
    """Create a new category after checking name/slug uniqueness."""
    duplicate = db.scalar(
        select(Category).where(
            (func.lower(Category.name) == payload.name.lower()) | (Category.slug == payload.slug)
        )
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A category with this name or slug already exists",
        )

    category = Category(name=payload.name, slug=payload.slug, description=payload.description)
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


def update_category(db: Session, category_id: int, payload: CategoryUpdate) -> Category:
    """Update an existing category's name, slug, or description."""
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    duplicate = db.scalar(
        select(Category).where(
            Category.id != category_id,
            (func.lower(Category.name) == payload.name.lower()) | (Category.slug == payload.slug),
        )
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Another category with this name or slug already exists",
        )

    category.name = payload.name
    category.slug = payload.slug
    category.description = payload.description
    db.commit()
    db.refresh(category)
    return category


def delete_category(db: Session, category_id: int) -> None:
    """Delete a category while preserving its books (sets category_id to NULL)."""
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    db.delete(category)
    db.commit()
    db.expire_all()
