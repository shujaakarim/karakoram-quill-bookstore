from decimal import Decimal
from app.db.models import Category, Product


def test_category_crud_and_set_null_on_delete(client, db_session, admin_user):
    res = client.post(
        "/api/auth/login",
        json={"email": "admin@test.com", "password": "AdminPass123!"},
    )
    assert res.status_code == 200
    csrf = client.cookies.get("csrf_token")

    created = client.post(
        "/api/categories",
        headers={"X-CSRF-Token": csrf},
        json={"name": "Poetry", "slug": "poetry", "description": "Verse collections"},
    )
    assert created.status_code == 201
    cat_id = created.json()["id"]

    # Duplicate rejected with 409
    dup = client.post(
        "/api/categories",
        headers={"X-CSRF-Token": csrf},
        json={"name": "Poetry", "slug": "poetry-2"},
    )
    assert dup.status_code == 409

    # Attach product, delete category, verify product remains with category_id=None
    prod = Product(
        title="Selected Poems",
        author_or_brand="Poet",
        description="Anthology",
        price=Decimal("12.00"),
        stock=5,
        image_url="/placeholder-book.svg",
        category_id=cat_id,
    )
    db_session.add(prod)
    db_session.commit()
    prod_id = prod.id

    deleted = client.delete(f"/api/categories/{cat_id}", headers={"X-CSRF-Token": csrf})
    assert deleted.status_code == 200

    prod_res = client.get(f"/api/products/{prod_id}")
    assert prod_res.status_code == 200
    assert prod_res.json()["category_id"] is None
