from decimal import Decimal
import math
from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.db.models import Category, Product
from app.schemas.product import PaginatedProducts, ProductCreate, ProductUpdate


def _resolve_category_id(db: Session, category_param: str) -> int | None:
    """Resolve a category slug or numeric ID to a category_id, or None if not found."""
    cleaned = category_param.strip()
    if cleaned.isdigit():
        return int(cleaned)
    cat_obj = db.scalar(select(Category).where(Category.slug == cleaned.lower()))
    return cat_obj.id if cat_obj else None


def get_paginated_products(
    db: Session,
    *,
    page: int,
    page_size: int,
    category: str | None = None,
    search: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    in_stock: bool | None = None,
    sort_by: str = "newest",
) -> PaginatedProducts:
    """Query PostgreSQL for filtered, sorted, and paginated books."""
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="min_price cannot be greater than max_price",
        )

    stmt = select(Product).options(selectinload(Product.category))
    count_stmt = select(func.count(Product.id))
    filters = []

    if category and category.strip():
        cat_id = _resolve_category_id(db, category)
        if cat_id is None:
            return PaginatedProducts(
                items=[], total=0, page=page, page_size=page_size, total_pages=0
            )
        filters.append(Product.category_id == cat_id)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(Product.title.ilike(pattern), Product.author_or_brand.ilike(pattern))
        )

    if min_price is not None:
        filters.append(Product.price >= min_price)
    if max_price is not None:
        filters.append(Product.price <= max_price)
    if in_stock is True:
        filters.append(Product.stock > 0)
    elif in_stock is False:
        filters.append(Product.stock == 0)

    if filters:
        stmt = stmt.where(*filters)
        count_stmt = count_stmt.where(*filters)

    total = db.scalar(count_stmt) or 0
    total_pages = math.ceil(total / page_size) if total > 0 else 0

    sort_map = {
        "newest": (Product.created_at.desc(), Product.id.desc()),
        "price_asc": (Product.price.asc(), Product.id.asc()),
        "price_desc": (Product.price.desc(), Product.id.desc()),
        "title_asc": (func.lower(Product.title).asc(), Product.id.asc()),
    }
    stmt = stmt.order_by(*sort_map[sort_by])

    offset = (page - 1) * page_size
    items = list(db.scalars(stmt.offset(offset).limit(page_size)).all())

    return PaginatedProducts(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def get_product_by_id(db: Session, product_id: int) -> Product:
    """Return a single book by ID or raise 404."""
    product = db.scalar(
        select(Product)
        .options(selectinload(Product.category))
        .where(Product.id == product_id)
    )
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return product


def _validate_product_references(
    db: Session,
    category_id: int | None,
    isbn: str | None,
    exclude_product_id: int | None = None,
) -> None:
    if category_id is not None and db.get(Category, category_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Referenced category not found",
        )
    if isbn is not None:
        stmt = select(Product).where(Product.isbn == isbn)
        if exclude_product_id is not None:
            stmt = stmt.where(Product.id != exclude_product_id)
        if db.scalar(stmt) is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A book with this ISBN already exists",
            )


def create_product(db: Session, payload: ProductCreate) -> Product:
    """Insert a new book into the catalogue."""
    _validate_product_references(db, payload.category_id, payload.isbn)
    product = Product(**payload.model_dump())
    db.add(product)
    db.commit()
    return get_product_by_id(db, product.id)


def update_product(db: Session, product_id: int, payload: ProductUpdate) -> Product:
    """Update an existing book's fields."""
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    _validate_product_references(
        db, payload.category_id, payload.isbn, exclude_product_id=product_id
    )
    for key, value in payload.model_dump().items():
        setattr(product, key, value)

    db.commit()
    return get_product_by_id(db, product_id)


def delete_product(db: Session, product_id: int) -> None:
    """Delete a book from the catalogue."""
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    db.delete(product)
    db.commit()
