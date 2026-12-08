from decimal import Decimal
from app.db.models import Category, Product


def _login(client, email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return client.cookies.get("csrf_token")


def _seed_sample_products(db_session):
    cat1 = Category(name="Novels & Fiction", slug="novels-fiction")
    cat2 = Category(name="Sci-Fi & Fantasy", slug="sci-fi-fantasy")
    db_session.add_all([cat1, cat2])
    db_session.flush()

    products = []
    for i in range(1, 26):
        cat = cat1 if i % 2 == 1 else cat2
        products.append(
            Product(
                title=f"Book Title {i:02d}",
                author_or_brand=f"Author {i % 5}",
                description=f"Description for book {i}",
                price=Decimal(f"{10 + i}.99"),
                stock=0 if i == 1 else (3 if i <= 5 else 15),
                image_url="/placeholder-book.svg",
                category_id=cat.id,
            )
        )
    db_session.add_all(products)
    db_session.commit()
    return cat1, cat2


def test_product_pagination_5_10_20(client, db_session):
    _seed_sample_products(db_session)

    # Default page_size=10
    r10 = client.get("/api/products")
    assert r10.status_code == 200
    d10 = r10.json()
    assert d10["total"] == 25
    assert d10["page"] == 1
    assert d10["page_size"] == 10
    assert d10["total_pages"] == 3
    assert len(d10["items"]) == 10

    # page_size=5
    r5 = client.get("/api/products?page=2&page_size=5")
    assert r5.status_code == 200
    assert len(r5.json()["items"]) == 5
    assert r5.json()["total_pages"] == 5

    # page_size=20
    r20 = client.get("/api/products?page=1&page_size=20")
    assert r20.status_code == 200
    assert len(r20.json()["items"]) == 20
    assert r20.json()["total_pages"] == 2

    # page_size > 50 rejected
    assert client.get("/api/products?page_size=51").status_code == 422


def test_product_filters_and_sorting(client, db_session):
    _seed_sample_products(db_session)

    # Category slug filter
    rc = client.get("/api/products?category=sci-fi-fantasy")
    assert rc.status_code == 200
    assert rc.json()["total"] == 12

    # Search filter
    rs = client.get("/api/products?search=Title 07")
    assert rs.status_code == 200
    assert rs.json()["total"] == 1

    # Price range + invalid range
    rp = client.get("/api/products?min_price=15&max_price=20")
    assert rp.status_code == 200
    assert all(15 <= float(p["price"]) <= 20 for p in rp.json()["items"])
    assert client.get("/api/products?min_price=30&max_price=10").status_code == 422

    # In stock filter
    rin = client.get("/api/products?in_stock=true&page_size=50")
    assert rin.status_code == 200
    assert rin.json()["total"] == 24

    # Sorting
    rsort = client.get("/api/products?sort_by=price_asc&page_size=5")
    prices = [float(p["price"]) for p in rsort.json()["items"]]
    assert prices == sorted(prices)


def test_product_crud_admin_vs_customer(client, db_session, admin_user):
    cat = Category(name="Classic Literature", slug="classic-literature")
    db_session.add(cat)
    db_session.commit()

    # Customer cannot create product
    client.post(
        "/api/auth/signup",
        json={"full_name": "Cust", "email": "cust@test.com", "password": "Password123!"},
    )
    csrf = client.cookies.get("csrf_token")
    res_cust = client.post(
        "/api/products",
        headers={"X-CSRF-Token": csrf},
        json={
            "title": "Blocked Book",
            "author_or_brand": "Nobody",
            "description": "Should fail",
            "price": "19.99",
            "stock": 5,
            "image_url": "/placeholder-book.svg",
            "category_id": cat.id,
        },
    )
    assert res_cust.status_code == 403

    # Admin can create, update, and delete product
    client.cookies.clear()
    admin_csrf = _login(client, "admin@test.com", "AdminPass123!")

    created = client.post(
        "/api/products",
        headers={"X-CSRF-Token": admin_csrf},
        json={
            "title": "Pride and Prejudice",
            "author_or_brand": "Jane Austen",
            "description": "Classic novel of manners.",
            "price": "14.50",
            "stock": 12,
            "image_url": "/placeholder-book.svg",
            "category_id": cat.id,
        },
    )
    assert created.status_code == 201
    prod_id = created.json()["id"]

    updated = client.put(
        f"/api/products/{prod_id}",
        headers={"X-CSRF-Token": admin_csrf},
        json={
            "title": "Pride and Prejudice (Annotated)",
            "author_or_brand": "Jane Austen",
            "description": "Updated edition.",
            "price": "16.50",
            "stock": 8,
            "image_url": "/placeholder-book.svg",
            "category_id": cat.id,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Pride and Prejudice (Annotated)"

    deleted = client.delete(f"/api/products/{prod_id}", headers={"X-CSRF-Token": admin_csrf})
    assert deleted.status_code == 200
    assert client.get(f"/api/products/{prod_id}").status_code == 404


def test_admin_can_upload_and_serve_cover_image(client, admin_user):
    csrf = _login(client, "admin@test.com", "AdminPass123!")
    png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"

    upload = client.post(
        "/api/images/upload",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("my_cover.png", png_bytes, "image/png")},
    )
    assert upload.status_code == 201
    data = upload.json()
    assert "id" in data
    assert data["url"].startswith("/media/book_covers/")

    served = client.get(f"/api/images/{data['id']}")
    assert served.status_code == 200
    assert served.content == png_bytes
    assert served.headers["content-type"] == "image/png"

    static_served = client.get(data["url"])
    assert static_served.status_code == 200
    assert static_served.content == png_bytes
