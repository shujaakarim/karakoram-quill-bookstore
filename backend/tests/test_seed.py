from sqlalchemy import func, select
from app.db.models import Category, Product, User
from app.db.seed import seed_database


def test_seed_is_idempotent_and_preserves_edits(db_session):
    first = seed_database(db_session)
    assert first["categories"] == 7
    assert first["products"] == 36
    assert first["users"] >= 1

    # Manually edit one product
    sample = db_session.scalar(select(Product).limit(1))
    assert sample is not None
    sample.title = "Manually Edited Title"
    db_session.commit()

    # Running seed again must not duplicate or overwrite
    second = seed_database(db_session)
    assert second == {"users": 0, "categories": 0, "products": 0}

    assert db_session.scalar(select(func.count(Category.id))) == 7
    assert db_session.scalar(select(func.count(Product.id))) == 36
    db_session.refresh(sample)
    assert sample.title == "Manually Edited Title"
    assert db_session.scalar(select(func.count(User.id))) >= 1
