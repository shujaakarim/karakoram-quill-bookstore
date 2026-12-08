from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.category import CategoryOut


class ProductBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    author_or_brand: str = Field(min_length=1, max_length=150)
    description: str = Field(min_length=1, max_length=5000)
    price: Decimal = Field(gt=Decimal("0"), max_digits=10, decimal_places=2)
    stock: int = Field(ge=0)
    image_url: str = Field(min_length=1, max_length=500)
    category_id: int | None = None
    isbn: str | None = Field(default=None, max_length=32)
    publisher: str | None = Field(default=None, max_length=150)
    publication_year: int | None = Field(default=None, ge=1000, le=2100)
    pages: int | None = Field(default=None, gt=0)

    @field_validator("title", "author_or_brand", "description", "image_url")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace")
        return cleaned

    @field_validator("isbn", "publisher")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ProductCreate(ProductBase):
    pass


class ProductUpdate(ProductBase):
    pass


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    author_or_brand: str
    description: str
    price: Decimal
    stock: int
    image_url: str
    category_id: int | None
    category: CategoryOut | None = None
    isbn: str | None
    publisher: str | None
    publication_year: int | None
    pages: int | None
    created_at: datetime
    updated_at: datetime


class PaginatedProducts(BaseModel):
    items: list[ProductOut]
    total: int
    page: int
    page_size: int
    total_pages: int
