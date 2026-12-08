-- Step 2: Create all Karakoram & Quill tables, constraints, and indexes from scratch
-- Run against 'karakoram_quill_db':
--   docker exec -i shuja_bookstore_db psql -U store_user -d karakoram_quill_db < database/02_create_tables.sql

-- 1. Users table (Customers & Administrators)
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20)  NOT NULL DEFAULT 'customer',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
    CONSTRAINT ck_users_role CHECK (role IN ('customer', 'admin'))
);

CREATE INDEX IF NOT EXISTS ix_users_id ON users (id);
CREATE INDEX IF NOT EXISTS ix_users_email ON users (email);
CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email_lower ON users (LOWER(email));


-- 2. Categories table
CREATE TABLE IF NOT EXISTS categories (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL UNIQUE,
    slug            VARCHAR(120) NOT NULL UNIQUE,
    description     TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE INDEX IF NOT EXISTS ix_categories_id ON categories (id);
CREATE UNIQUE INDEX IF NOT EXISTS ix_categories_slug ON categories (slug);


-- 3. Products (Books) table
CREATE TABLE IF NOT EXISTS products (
    id                  SERIAL PRIMARY KEY,
    title               VARCHAR(200)   NOT NULL,
    author_or_brand     VARCHAR(150)   NOT NULL,
    description         TEXT           NOT NULL,
    price               NUMERIC(10, 2) NOT NULL,
    stock               INTEGER        NOT NULL DEFAULT 10,
    image_url           VARCHAR(500)   NOT NULL,
    category_id         INTEGER        REFERENCES categories(id) ON DELETE SET NULL,
    isbn                VARCHAR(32)    UNIQUE,
    publisher           VARCHAR(150),
    publication_year    INTEGER,
    pages               INTEGER,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
    updated_at          TIMESTAMPTZ    NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
    CONSTRAINT ck_products_price_positive CHECK (price > 0),
    CONSTRAINT ck_products_stock_non_negative CHECK (stock >= 0),
    CONSTRAINT ck_products_pages_positive CHECK (pages IS NULL OR pages > 0)
);

CREATE INDEX IF NOT EXISTS ix_products_id ON products (id);
CREATE INDEX IF NOT EXISTS ix_products_title ON products (title);
CREATE INDEX IF NOT EXISTS ix_products_author_or_brand ON products (author_or_brand);
CREATE INDEX IF NOT EXISTS ix_products_price ON products (price);
CREATE INDEX IF NOT EXISTS ix_products_category_id ON products (category_id);


-- 4. Uploaded Images table (Book covers imported from local system)
CREATE TABLE IF NOT EXISTS uploaded_images (
    id              SERIAL PRIMARY KEY,
    filename        VARCHAR(255) NOT NULL,
    content_type    VARCHAR(100) NOT NULL,
    data            BYTEA        NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE INDEX IF NOT EXISTS ix_uploaded_images_id ON uploaded_images (id);
