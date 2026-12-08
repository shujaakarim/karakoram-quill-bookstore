from decimal import Decimal
from app.core.security import hash_password
from app.db.models import Category, Product, User


def test_admin_users_pagination_delete_and_stats(client, db_session, admin_user):
    cust = User(
        full_name="Target Reader",
        email="target@test.com",
        password_hash=hash_password("Password123!"),
        role="customer",
    )
    cat = Category(name="History", slug="history")
    db_session.add_all([cust, cat])
    db_session.flush()
    db_session.add_all(
        [
            Product(
                title="Low Stock Book",
                author_or_brand="Historian",
                description="Few copies left",
                price=Decimal("22.00"),
                stock=2,
                image_url="/placeholder-book.svg",
                category_id=cat.id,
            ),
            Product(
                title="In Stock Book",
                author_or_brand="Historian",
                description="Plenty left",
                price=Decimal("25.00"),
                stock=15,
                image_url="/placeholder-book.svg",
                category_id=cat.id,
            ),
        ]
    )
    db_session.commit()

    # Login as admin
    client.post("/api/auth/login", json={"email": "admin@test.com", "password": "AdminPass123!"})
    csrf = client.cookies.get("csrf_token")

    # Dashboard stats
    stats = client.get("/api/admin/dashboard/stats")
    assert stats.status_code == 200
    assert stats.json() == {
        "total_products": 2,
        "total_categories": 1,
        "total_users": 2,
        "low_stock_products": 1,
    }

    # Paginated user list never exposes password_hash
    users_res = client.get("/api/users?page=1&page_size=10&search=target")
    assert users_res.status_code == 200
    users_data = users_res.json()
    assert users_data["total"] == 1
    assert "password_hash" not in users_data["items"][0]

    # Self-deletion rejected
    self_del = client.delete(f"/api/users/{admin_user.id}", headers={"X-CSRF-Token": csrf})
    assert self_del.status_code == 400

    # Deleting another user succeeds
    other_del = client.delete(f"/api/users/{cust.id}", headers={"X-CSRF-Token": csrf})
    assert other_del.status_code == 200
