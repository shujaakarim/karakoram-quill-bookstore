-- Step 1: Create the custom PostgreSQL database from scratch
-- Run against the default 'postgres' maintenance database:
--   docker exec -i shuja_bookstore_db psql -U store_user -d postgres < database/01_create_database.sql

CREATE DATABASE karakoram_quill_db
    WITH
    OWNER = store_user
    ENCODING = 'UTF8'
    LC_COLLATE = 'en_US.utf8'
    LC_CTYPE = 'en_US.utf8'
    TEMPLATE = template0;
