"""Create the custom PostgreSQL database from scratch, run Alembic migrations,
download book cover images from the internet into backend/media/book_covers/,
and seed initial admin, demo customer, categories, and books.

Run from backend/:
    .\\.venv\\Scripts\\python.exe -m app.db.init_db
"""

from pathlib import Path
import subprocess
import sys

import psycopg
from psycopg import sql

from app.core.config import BACKEND_DIR, settings
from app.db.database import SessionLocal
from app.db.seed import seed_database


def ensure_database_exists() -> None:
    """Connect to PostgreSQL maintenance DB and create custom DB if missing."""
    base_url = settings.DATABASE_URL.replace("postgresql+psycopg://", "postgresql://")
    try:
        with psycopg.connect(base_url, autocommit=True) as _:
            print(f"Database '{settings.POSTGRES_DB}' is reachable.")
            return
    except psycopg.OperationalError:
        pass

    maintenance_url = base_url.rsplit("/", 1)[0] + "/postgres"
    with psycopg.connect(maintenance_url, autocommit=True) as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT 1 FROM pg_database WHERE datname = %s",
                (settings.POSTGRES_DB,),
            )
            exists = cur.fetchone() is not None
            if not exists:
                cur.execute(
                    sql.SQL("CREATE DATABASE {}").format(
                        sql.Identifier(settings.POSTGRES_DB)
                    )
                )
                print(f"Created custom database '{settings.POSTGRES_DB}' from scratch.")
            else:
                print(f"Database '{settings.POSTGRES_DB}' already exists.")


def run_migrations() -> None:
    """Apply Alembic migrations to head."""
    subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(BACKEND_DIR),
        check=True,
    )
    print("Alembic migrations applied successfully.")


def main() -> None:
    ensure_database_exists()
    run_migrations()
    db = SessionLocal()
    try:
        counts = seed_database(db, download_covers=True)
        print(
            f"Initialization complete — created {counts['users']} user(s), "
            f"{counts['categories']} category(ies), {counts['products']} product(s)."
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
