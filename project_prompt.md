# Shuja Book Store — Project Specification

This document is the functional and technical blueprint for **Shuja Book Store**. Read it alongside [`persona_store_rules.md`](./persona_store_rules.md) before building or modifying the project. Where `persona_store_rules.md` sets the engineering and security guardrails, this spec defines what the application does and how the pieces fit together. If anything conflicts, follow the stricter security rule in `persona_store_rules.md`.

---

## 1. Goal & Scope

Build a clean, medium-complexity full-stack online bookstore from scratch.

### What's Included in v1
- PostgreSQL 16 running in Docker with a persistent volume
- Modular FastAPI REST API using SQLAlchemy 2.x and Alembic migrations
- `bcrypt` password hashing and JWT authentication via `HttpOnly` cookies (with CSRF protection)
- Server-side role-based access control (`customer` and `admin`)
- Book and category management, plus server-side pagination, search, filtering, and sorting
- Responsive React + Tailwind storefront with a `localStorage` guest shopping cart
- Protected admin dashboard
- Automated `pytest` suite and accurate setup documentation

### Out of Scope for v1
Keep the architecture straightforward—no microservices, Kubernetes, Redis, GraphQL, message queues, or event-driven buses. Payment processing, order placement, shipping integrations, coupons, and order history are intentionally deferred to future releases.

---

## 2. Store Identity & Visual Direction

- **Store Name:** Shuja Book Store *(optional alternative: Shuja Chapter & Verse)*
- **Tagline:** *"Curated Stories, Timeless Novels & Modern Reads."*
- **Style:** Warm, inviting editorial aesthetic inspired by independent bookstores and literary magazines.

### Color Palette

| Purpose | Hex |
| :--- | :--- |
| Deep navy / charcoal | `#1E293B` |
| Warm cream background | `#FAF8F5` |
| Amber / gold accent | `#D97706` |
| White cards | `#FFFFFF` |
| Muted text | `#64748B` |

The UI should feel uncluttered and readable, with a responsive navbar, welcoming hero banner, prominent search bar, quick category pills, clean product grid, clear hover/focus/loading/disabled states, and accessible keyboard navigation.

### Seeded Categories

| Name | Slug |
| :--- | :--- |
| Novels & Fiction | `novels-fiction` |
| Mystery & Thriller | `mystery-thriller` |
| Sci-Fi & Fantasy | `sci-fi-fantasy` |
| Self-Help & Growth | `self-help-growth` |
| Classic Literature | `classic-literature` |
| Biographies & History | `biographies-history` |

Each category stores a unique `name`, unique URL-friendly `slug`, optional `description`, and `created_at` / `updated_at` timestamps.

---

## 3. Tech Stack

- **Database:** PostgreSQL 16 via Docker Compose (named volume + `pg_isready` healthcheck)
- **Backend:** Python 3.11+, FastAPI, SQLAlchemy 2.x, Pydantic v2, `pydantic-settings`, Alembic, `psycopg`, `bcrypt`, `PyJWT`, `pytest` (with FastAPI `TestClient`)
- **Frontend:** React, Vite, JavaScript, Tailwind CSS, React Router, centralized Axios or Fetch API client, Lucide icons

Pin verified, compatible dependency versions in `backend/requirements.txt`.

---

## 4. Target Project Structure

```text
personal_store_web/
├── .gitignore
├── docker-compose.yml
├── persona_store_rules.md
├── project_prompt.md
├── README.md
├── backend/
│   ├── .env
│   ├── .env.example
│   ├── .venv/
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── alembic.ini
│   ├── alembic/versions/
│   ├── tests/
│   │   ├── conftest.py
│   │   ├── test_auth.py
│   │   ├── test_products.py
│   │   ├── test_categories.py
│   │   ├── test_users.py
│   │   └── test_admin.py
│   └── app/
│       ├── main.py
│       ├── core/          # config.py, security.py, deps.py
│       ├── db/            # database.py, models.py, seed.py
│       ├── schemas/       # auth.py, user.py, category.py, product.py
│       ├── routers/       # auth.py, products.py, categories.py, users.py, admin.py
│       └── services/      # auth_service.py, product_service.py, user_service.py (as needed)
└── frontend/
    ├── .env.example
    ├── package.json
    ├── index.html
    └── src/
        ├── api/client.js
        ├── context/       # AuthContext.jsx, CartContext.jsx, ToastContext.jsx
        ├── components/    # Navbar, Footer, ProductCard, ProtectedRoute, Pagination, etc.
        └── pages/         # Home, ProductDetail, Login, Signup, Profile, AdminDashboard
```

*Only add `services/` modules where business logic justifies them—don't create empty files just to match the layout.*

---

## 5. Database Schema

Define ORM models in `backend/app/db/models.py` using SQLAlchemy 2.x conventions, explicit constraints, indexes, and UTC timestamps. Manage all schema changes through Alembic migrations.

### 5.1 `users`

| Column | Type & Constraints |
| :--- | :--- |
| `id` | Integer, primary key |
| `full_name` | String, required |
| `email` | String, required, case-insensitive unique index (`lower(email)`) |
| `password_hash` | String, required |
| `role` | String, required, default `"customer"` (`"customer"` or `"admin"`) |
| `created_at` | UTC timestamp |
| `updated_at` | UTC timestamp |

### 5.2 `categories`

| Column | Type & Constraints |
| :--- | :--- |
| `id` | Integer, primary key |
| `name` | String, required, unique |
| `slug` | String, required, unique |
| `description` | Text, nullable |
| `created_at` | UTC timestamp |
| `updated_at` | UTC timestamp |

### 5.3 `products`

| Column | Type & Constraints |
| :--- | :--- |
| `id` | Integer, primary key |
| `title` | String, required, indexed |
| `author_or_brand` | String, required |
| `description` | Text, required |
| `price` | `NUMERIC(10, 2)`, required, `> 0`, indexed |
| `stock` | Integer, required, default `10`, `>= 0` |
| `image_url` | String, required |
| `category_id` | Nullable FK to `categories.id` (`ON DELETE SET NULL`), indexed |
| `isbn` | Optional string (unique when provided) |
| `publisher` | Optional string |
| `publication_year` | Optional integer |
| `pages` | Optional integer (`> 0` when provided) |
| `created_at` | UTC timestamp |
| `updated_at` | UTC timestamp |

Deleting a category sets `products.category_id` to `NULL` rather than deleting books. Use `NUMERIC` / Python `Decimal` for prices—never binary floating-point.

---

## 6. Environment & Docker Setup

### `backend/.env.example`

```ini
POSTGRES_USER=store_user
POSTGRES_PASSWORD=replace_with_local_password
POSTGRES_DB=shuja_book_store
DATABASE_URL=postgresql+psycopg://store_user:replace_with_local_password@localhost:5432/shuja_book_store

SECRET_KEY=replace_with_a_long_random_secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_strong_password

ALLOWED_ORIGINS=http://localhost:5173
ENVIRONMENT=development

# Optional local-dev demo customer
SEED_DEMO_CUSTOMER=false
DEMO_CUSTOMER_EMAIL=reader@example.com
DEMO_CUSTOMER_PASSWORD=replace_with_a_demo_password
```

### `frontend/.env.example`

```ini
VITE_API_BASE_URL=http://localhost:8000
```

Validate required backend settings at startup so missing/invalid config fails clearly.

### `docker-compose.yml`
- Run PostgreSQL 16 with credentials sourced from `backend/.env`.
- Persist data in a named Docker volume (`postgres_data`) so container restarts never wipe records.
- Include a `pg_isready` healthcheck and an appropriate local restart policy.

---

## 7. Backend API (`/api`)

All request and response bodies must use explicit Pydantic schemas, with DB sessions injected via `Depends(get_db)`. Never expose `password_hash`, stack traces, or SQL errors.

### 7.1 Auth — `/api/auth`
- `POST /api/auth/signup` *(Public)*: Accepts `full_name`, `email`, `password`. Normalizes email, rejects duplicates (`409`), hashes password with `bcrypt`, always creates a `customer` account, sets the `HttpOnly` auth cookie, and returns the public profile.
- `POST /api/auth/login` *(Public)*: Accepts `email`, `password`. Verifies credentials against the stored hash, returns a generic error on failure, enforces login rate limiting (`429`), sets the auth cookie, and returns the public profile.
- `GET /api/auth/me` *(Authenticated)*: Returns `id`, `full_name`, `email`, `role`, `created_at`.
- `POST /api/auth/logout` *(Authenticated)*: Clears the auth cookie using matching path/attributes.

Configure CORS with explicit `ALLOWED_ORIGINS` and `allow_credentials=True` (no wildcard origins), and implement CSRF protection for cookie-authenticated state-changing requests.

### 7.2 Products — `/api/products`
- `GET /api/products` *(Public)*: Server-side filtering, deterministic sorting (with a unique secondary sort key), and pagination in PostgreSQL.
  - Query params:
    - `page` (int, default `1`, min `1`)
    - `page_size` (int, default `10`, allowed `5`, `10`, `20`, hard max `50`)
    - `category` (slug or ID)
    - `search` (matches title and author)
    - `min_price`, `max_price` (reject `min_price > max_price`)
    - `in_stock` (bool)
    - `sort_by`: `newest`, `price_asc`, `price_desc`, `title_asc`
  - Response shape:
    ```json
    {
      "items": [],
      "total": 30,
      "page": 1,
      "page_size": 10,
      "total_pages": 3
    }
    ```
- `GET /api/products/{id}` *(Public)*: Returns product details + category info, or `404`.
- `POST /api/products` *(Admin)*: Creates a product with backend validation.
- `PUT /api/products/{id}` *(Admin)*: Updates an existing product (`404` if missing).
- `DELETE /api/products/{id}` *(Admin)*: Deletes a product (`404` if missing).

### 7.3 Categories — `/api/categories`
- `GET /api/categories` *(Public)*: Lists all categories.
- `POST /api/categories` *(Admin)*: Creates a category (`name`, `slug`, optional `description`); returns `409` on duplicate name or slug.
- `PUT /api/categories/{id}` *(Admin)*: Updates a category (`404` if missing, `409` on conflict).
- `DELETE /api/categories/{id}` *(Admin)*: Deletes a category; leaves associated products intact with `category_id = NULL`.

### 7.4 Users — `/api/users` *(Admin-only)*
- `GET /api/users`: Paginated list (`page`, `page_size`, `search`) returning `id`, `full_name`, `email`, `role`, `created_at`.
- `DELETE /api/users/{id}`: Deletes a user (`404` if missing). Must reject self-deletion of the currently authenticated admin.

### 7.5 Admin Dashboard — `/api/admin` *(Admin-only)*
- `GET /api/admin/dashboard/stats`: Returns live DB counts:

```json
{
  "total_products": 30,
  "total_categories": 6,
  "total_users": 10,
  "low_stock_products": 4
}
```

*(For v1, low stock is defined as `stock < 5`.)*

### 7.6 Health — `/api/health`
- `GET /api/health` *(Public)*: Executes a real DB query and returns `200` `{"status": "ok", "database": "connected"}` when healthy, or an appropriate error status if unreachable without leaking connection details.

---

## 8. Frontend Pages & User Flows

Make sure all views work cleanly across mobile, tablet, and desktop with semantic HTML, accessible labels, and visible focus states.

- **Home / Storefront (`/`)**: Navbar (logo, store link, categories, search, cart badge, login/signup or account/logout, admin link for admins only), hero banner with search and CTA, category pills, filter/sort bar (search with debounce & stale-response protection, category, min/max price, in-stock toggle, sort selector, `Reset Filters`), responsive product grid (cover with local fallback, title, author, category, price, stock badge, View Details, Add to Cart), pagination (`Showing X–Y of Z products`, `5/10/20` selector, Prev/pages/Next), and loading/empty/error states.
- **Shopping Cart Drawer**: Works for guests via `localStorage` (storing only minimal data like product IDs and quantities). Supports add, increment/decrement, remove, item count, subtotal, persistence across reloads, and graceful handling of unavailable items or price changes.
- **Product Detail (`/product/:id`)**: Cover with fallback, title, author, category, price, stock status, description, optional bibliographic fields (`isbn`, `publisher`, `publication_year`, `pages`), Add to Cart, back link, and a clean `404` state.
- **Login (`/login`) & Signup (`/signup`)**: Client + server validation feedback, loading state, duplicate-email / invalid-credentials messages, and redirect on success. Signup has no role selector. Auth relies on `HttpOnly` cookies (never `localStorage`).
- **Admin Dashboard (`/admin`)**: Guarded via `ProtectedRoute` on the frontend and enforced on the backend.
  - **Overview tab:** Live stats from `/api/admin/dashboard/stats`.
  - **Products tab:** Paginated table, search, add/edit modal, delete with confirmation dialog, image fallback, and toast notifications.
  - **Categories tab:** List, create/edit, delete with confirmation, and duplicate name/slug error handling.
  - **Users tab:** Paginated table, search by name/email, delete with confirmation (self-deletion blocked).

---

## 9. Seed Data (`backend/app/db/seed.py`)

Run seeding explicitly via CLI after applying Alembic migrations:
- **Admin:** Created from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Fail clearly if missing.
- **Demo Customer (optional):** Created only when `ENVIRONMENT=development` and `SEED_DEMO_CUSTOMER=true`.
- **Categories & Books:** Seed the 6 categories above and at least 30 sample books (5+ per category) with realistic titles, authors, descriptions, positive prices, stock, and Open Library cover URLs (`https://covers.openlibrary.org/b/isbn/{ISBN}-L.jpg`) where a real ISBN is known—never invent ISBNs, and fall back gracefully to the local placeholder image.
- **Idempotency:** Re-running `seed.py` must never create duplicates, reset existing passwords, overwrite manual product edits, or delete records.

---

## 10. Automated Testing

Use `pytest` with an isolated test database (`shuja_book_store_test`). Cover:
- **Auth:** Valid/invalid signup, duplicate email (`409`), forced `customer` role, valid/invalid login, `/api/auth/me`, logout cookie clearing, no leaked `password_hash`, and `401`/`403` enforcement.
- **Products:** Listing, detail, `404`, admin CRUD, customer rejection, invalid price/stock, category/search/price/stock filters, sorting, and pagination (`5`, `10`, `20` + stable ordering).
- **Categories:** Public list, admin CRUD, duplicate conflicts, and `ON DELETE SET NULL` preserving products.
- **Users & Admin:** Paginated user list, search, customer rejection, deleting another user, blocking admin self-delete, and accurate dashboard stats / low-stock count.
- **Seed & Health:** Idempotent re-seeding and `/api/health` DB connectivity check.

---

## 11. Build Stages

Build and verify incrementally rather than generating everything at once:

1. **Foundation:** Repo structure, `.gitignore`, `.env.example` files, `docker-compose.yml`, and healthy PostgreSQL container.
2. **Backend & DB:** `backend/.venv`, dependencies, Pydantic settings, SQLAlchemy models, Alembic setup, and initial migration.
3. **Health & Seeding:** `/api/health` and idempotent `seed.py` (admin, 6 categories, 30+ books).
4. **Auth & Security:** Password hashing, signup/login/logout/me, JWT cookies, CSRF protection, and role dependencies.
5. **Core APIs:** Products (with pagination/filters/sorting), categories, users, and admin stats endpoints + tests.
6. **Frontend Foundation:** Vite + React + Tailwind + React Router, shared layout, centralized API client, and `AuthContext`.
7. **Storefront & Cart:** Homepage, category pills, search/filters/sorting, pagination, product detail page, and guest cart drawer.
8. **Auth & Admin UI:** Login/signup pages, session restoration, protected `/admin` route, and Overview/Products/Categories/Users tabs.
9. **Final Verification:** Full `pytest` run, `npm run build`, end-to-end UI checks across screen sizes, `git status` review, and final `README.md` verification.
