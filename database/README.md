# Karakoram & Quill — Database Folder

This folder contains the explicit PostgreSQL SQL scripts to inspect or create the database and all 4 tables from scratch:

1. **`01_create_database.sql`** — Creates `karakoram_quill_db`.
2. **`02_create_tables.sql`** — Creates all tables (`users`, `categories`, `products`, `uploaded_images`), `CHECK` constraints, foreign keys (`ON DELETE SET NULL`), and indexes.

### Option A: Automated Setup (Recommended — includes Alembic + Seed Data + Local Covers)
From `backend/`:
```powershell
.\.venv\Scripts\python.exe -m app.db.init_db
```

### Option B: Run Raw SQL Scripts Directly in Docker PostgreSQL
From the repository root:
```powershell
docker exec -i shuja_bookstore_db psql -U store_user -d postgres < database/01_create_database.sql
docker exec -i shuja_bookstore_db psql -U store_user -d karakoram_quill_db < database/02_create_tables.sql
```
