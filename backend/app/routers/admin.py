from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import require_admin
from app.db.database import get_db
from app.db.models import Category, Product, User

router = APIRouter(prefix="/api/admin", tags=["Admin"])

LOW_STOCK_THRESHOLD = 5


class DashboardStats(BaseModel):
    total_products: int
    total_categories: int
    total_users: int
    low_stock_products: int


@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> DashboardStats:
    """Calculate live store statistics from PostgreSQL (Admin only)."""
    total_products = db.scalar(select(func.count(Product.id))) or 0
    total_categories = db.scalar(select(func.count(Category.id))) or 0
    total_users = db.scalar(select(func.count(User.id))) or 0
    low_stock_products = (
        db.scalar(select(func.count(Product.id)).where(Product.stock < LOW_STOCK_THRESHOLD))
        or 0
    )

    return DashboardStats(
        total_products=total_products,
        total_categories=total_categories,
        total_users=total_users,
        low_stock_products=low_stock_products,
    )
