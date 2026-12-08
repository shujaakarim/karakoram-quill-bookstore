from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.deps import require_admin, require_csrf
from app.db.database import get_db
from app.db.models import Product, User
from app.schemas.product import PaginatedProducts, ProductCreate, ProductOut, ProductUpdate
from app.services import product_service

router = APIRouter(prefix="/api/products", tags=["Products"])


@router.get("", response_model=PaginatedProducts)
def list_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    category: str | None = Query(None),
    search: str | None = Query(None),
    min_price: Decimal | None = Query(None, gt=0),
    max_price: Decimal | None = Query(None, gt=0),
    in_stock: bool | None = Query(None),
    sort_by: Literal["newest", "price_asc", "price_desc", "title_asc"] = Query("newest"),
    db: Session = Depends(get_db),
) -> PaginatedProducts:
    """List books with server-side pagination, filtering, and deterministic sorting."""
    return product_service.get_paginated_products(
        db,
        page=page,
        page_size=page_size,
        category=category,
        search=search,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        sort_by=sort_by,
    )


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)) -> Product:
    """Get a single book by ID."""
    return product_service.get_product_by_id(db, product_id)


@router.post(
    "",
    response_model=ProductOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Product:
    """Create a new book product (Admin only)."""
    return product_service.create_product(db, payload)


@router.put(
    "/{product_id}",
    response_model=ProductOut,
    dependencies=[Depends(require_csrf)],
)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Product:
    """Update an existing book product (Admin only)."""
    return product_service.update_product(db, product_id, payload)


@router.delete(
    "/{product_id}",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(require_csrf)],
)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> dict[str, str]:
    """Delete a book product (Admin only)."""
    product_service.delete_product(db, product_id)
    return {"detail": "Product deleted successfully"}
