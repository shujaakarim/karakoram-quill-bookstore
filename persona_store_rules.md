# Personal Store Web — Engineering Rules & Guardrails

Read this alongside [`project_prompt.md`](./project_prompt.md) before writing, changing, or running code in this repository. These guidelines exist to keep the project secure, straightforward to maintain, and easy for a developer to understand and verify step by step.

---

## 1. Security & Secrets Management

### 1.1 Environment Variables
- Keep all sensitive configuration in `backend/.env` and **never** hardcode credentials, signing keys, or passwords in source files.
- Required backend variables:
  - `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL`
  - `SECRET_KEY` (a strong, randomly generated JWT signing secret)
  - `ALGORITHM` (explicitly configured, e.g. `HS256`)
  - `ACCESS_TOKEN_EXPIRE_MINUTES`
  - `ADMIN_EMAIL`, `ADMIN_PASSWORD`
  - `ALLOWED_ORIGINS`
- Keep `backend/.env.example` up to date with safe placeholder values only—no real passwords or keys.
- Point Docker Compose to the same `backend/.env` file so the database container and FastAPI app share a single source of truth.
- Create the Python virtual environment strictly at `backend/.venv/` using `python -m venv .venv`.
- Any environment variable exposed to the frontend (`VITE_*`) is public in the browser bundle. Never place backend secrets in `frontend/.env*`.

### 1.2 Git Hygiene
Make sure `.gitignore` excludes at least:

```gitignore
.env
.env.*
!.env.example
.venv/
__pycache__/
*.py[cod]
.pytest_cache/
.mypy_cache/
.ruff_cache/
node_modules/
dist/
coverage/
htmlcov/
.vscode/
.idea/
.DS_Store
```

- Also exclude local database volumes, dumps, and generated log files, while keeping migrations, source code, tests, and `.env.example` tracked.
- Check `git status` before every commit to confirm no secrets or local data directories are staged.
- If a secret ever gets committed, deleting it in a follow-up commit is not enough—rotate the credential immediately.

### 1.3 Authentication & Passwords
- Hash all passwords with `bcrypt` via a maintained library. Never store or log plaintext passwords, and never return `password` or `password_hash` in any API response.
- Enforce a minimum password length of 8 characters and handle `bcrypt`'s 72-byte input limit cleanly.
- Validate JWT signature, expiration, and configured algorithm on every authenticated request.
- Store auth tokens in `HttpOnly`, `SameSite` cookies (with `Secure` enabled under HTTPS) rather than `localStorage`, and pair cookie-based auth with CSRF protection on state-changing requests. If a bearer-token approach is ever used instead, document the trade-off explicitly.
- Add rate limiting (or equivalent brute-force protection) on login, and handle expired sessions gracefully on the frontend.
- Never log JWTs, session cookies, or sensitive headers.

### 1.4 Authorization & Admin Protection
- Public signup must **always** assign the `customer` role on the server. Ignore any role field sent by the client.
- Enforce authentication and role checks on every protected/admin backend route. Hiding UI links or wrapping routes in React is for UX only—it is not security.
- Seed the initial admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, never from hardcoded defaults. Repeated seed runs must not overwrite an existing admin's password or user edits.
- Prevent administrators from deleting their own currently logged-in account.
- Verify resource ownership before allowing access or updates to user-specific data.

---

## 2. Architecture & Folder Structure

Aim for a clean, medium-complexity layout—avoid both giant single-file modules and over-engineered abstractions.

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
│   ├── alembic.ini
│   ├── alembic/versions/
│   ├── tests/
│   └── app/
│       ├── main.py
│       ├── core/          # config.py, security.py, deps.py
│       ├── db/            # database.py, models.py, seed.py
│       ├── schemas/       # Pydantic request/response models
│       ├── routers/       # HTTP route handlers
│       └── services/      # Reusable business logic (only where justified)
└── frontend/
    ├── .env.example
    ├── package.json
    ├── index.html
    └── src/
        ├── api/           # Centralized HTTP client
        ├── context/       # Shared auth, cart, toast state
        ├── components/    # Reusable UI pieces
        ├── pages/         # Route-level views
        ├── App.jsx
        └── main.jsx
```

*Note: Only add `services/` modules when business logic is substantial enough to warrant them—don't create empty placeholder files just to mirror a diagram.*

### Backend Responsibilities
- `main.py`: FastAPI app setup, middleware, CORS, health route, and router registration.
- `core/config.py`: Typed settings loaded from environment variables.
- `core/security.py`: Password hashing/verification and JWT helpers.
- `core/deps.py`: Database session injection and auth/admin dependencies.
- `db/database.py`: SQLAlchemy engine, session factory, and declarative base.
- `db/models.py`: SQLAlchemy ORM models.
- `db/seed.py`: Idempotent CLI seed script.
- `schemas/`: Explicit Pydantic v2 request and response schemas.
- `routers/`: HTTP routing, status codes, and input/output wiring.

### Frontend Responsibilities
- `api/`: Centralized API client (keep raw `fetch`/Axios setup out of page components).
- `context/`: Shared state such as authentication, cart, and notifications.
- `components/`: Reusable UI building blocks.
- `pages/`: Route-level pages.

---

## 3. Coding Standards, API Design & Pagination

### 3.1 Separation of Concerns
- Keep routers focused on HTTP semantics (status codes, request parsing, dependency injection).
- Inject database sessions via `Depends(get_db)`.
- Extract shared or complex business rules into helper/service functions rather than duplicating logic across routes.
- Use clear, descriptive naming throughout.

### 3.2 Pagination & Filtering
`GET /api/products` must support server-side pagination and filtering with:
- `page` (default `1`, min `1`)
- `page_size` (default `10`, allowed options `5`, `10`, `20`, hard max `50`)
- `category`, `search`, `min_price`, `max_price`, `in_stock`, `sort_by`

Standard paginated response shape:

```json
{
  "items": [],
  "total": 30,
  "page": 1,
  "page_size": 10,
  "total_pages": 3
}
```

Key rules:
- Never return unbounded lists for products or users—paginate both on the server.
- Perform all filtering, sorting, and pagination in PostgreSQL, never in Python or browser memory.
- Use deterministic sorting (add a unique secondary sort key like `id` so items don't jump between pages).
- Document and handle out-of-range page requests consistently.
- On the frontend, show a range indicator (e.g. `Showing 1–10 of 30 products`), a page-size selector (`5`, `10`, `20`), and `Prev` / page numbers / `Next` controls. Reset to page `1` whenever filters or page size change.

### 3.3 Validation & Error Handling
- Validate all incoming data with Pydantic on the backend; never rely on frontend validation alone.
- Key field rules:
  - Product `title`: required, non-empty after trimming whitespace.
  - `price`: positive, stored as PostgreSQL `NUMERIC` / Python `Decimal` (never `float`).
  - `stock`: integer `>= 0`.
  - `email`: valid format, normalized consistently (trimmed and lowercased).
  - `password`: minimum 8 characters with safe `bcrypt` byte-length handling.
  - Foreign keys (such as `category_id`), `min_price <= max_price`, `sort_by`, and pagination parameters must all be validated.
- Use standard HTTP status codes (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `429`) and return consistent JSON error payloads without leaking stack traces, SQL errors, or internal details.
- Always serialize responses through explicit Pydantic schemas so internal fields are never accidentally exposed.

---

## 4. Database, Migrations & Docker

### 4.1 Schema & Query Hygiene
- Use SQLAlchemy 2.x patterns with explicit primary keys, foreign keys, uniqueness constraints, nullability, and UTC `created_at` / `updated_at` timestamps.
- Index frequently queried columns: `users.email`, `products.title`, `products.category_id`, and `products.price`.
- Use transactions for multi-step writes, choose `ON DELETE` behavior deliberately (e.g. deleting a category sets `products.category_id` to `NULL` rather than deleting books), and stick to parameterized SQLAlchemy queries.

### 4.2 Alembic Migrations
- Manage all schema changes with Alembic—never use `Base.metadata.create_all()` as the schema-management strategy.
- Review generated migration scripts before applying them, commit them to Git, and keep them reproducible on a fresh database.
- Never fix migration issues by blindly dropping tables or wiping data.

### 4.3 Docker, Healthchecks & Seeding
- Run PostgreSQL 16 via Docker Compose with a persistent named volume and a `pg_isready` healthcheck so data survives container restarts.
- Log database connection errors clearly without exposing credentials.
- `GET /api/health` must run a real database query to verify connectivity (not return a hardcoded `"ok"`), returning `200` when healthy and an error status when unreachable.
- `backend/app/db/seed.py` must be idempotent:
  - Create the initial admin from environment variables.
  - Seed sample categories and at least 30 demo books so pagination works out of the box.
  - Never create duplicates, reset existing passwords, or overwrite manual edits on repeat runs, and never use real customer data.

---

## 5. Frontend Quality & UX

- Build with React, Vite, Tailwind CSS, and React Router, keeping API calls in a centralized client.
- Allow guests to browse, search, filter, sort, view product details, and manage a `localStorage` shopping cart without logging in.
- Store only minimal cart data (such as product IDs and quantities) in `localStorage`—never tokens or personal data. Before any future checkout flow, always re-fetch current prices and stock from the backend.
- Protect the admin dashboard for product, category, and user management; show confirmation dialogs before any destructive action (and block admin self-deletion).
- Cover the basics of a polished UI: responsive navbar and grid across mobile/tablet/desktop, loading skeletons/spinners, helpful empty states with a `Reset Filters` action, toast feedback, double-submit prevention, inline field validation, local image fallbacks when remote covers fail, and accessible labels/contrast/keyboard navigation.

---

## 6. Automated Testing

Use `pytest` with FastAPI `TestClient` against an isolated test database—never run tests against development or production data. At minimum, cover:

1. Health endpoint and database connectivity.
2. Signup validation, duplicate email conflicts (`409`), and forced `customer` role assignment.
3. Login with valid/invalid credentials and protected-route rejection (`401`/`403`).
4. Admin-only access control and prevention of admin self-deletion.
5. Product CRUD, validation errors, `404` handling, category references, and `ON DELETE SET NULL`.
6. Product pagination (`5`, `10`, `20`), deterministic sorting, and all filters (search, category, price range, stock).
7. Paginated user listing and ensuring password hashes/secrets never appear in responses.
8. Idempotent seed behavior.

Always distinguish between tests that were *written*, *run*, and *passed*—fix failures before moving on.

---

## 7. Working Style & Scope Control

### Development Workflow
- **Inspect first:** Check existing files, dependencies, and database state before making edits; never overwrite working code without understanding it.
- **Work in small stages:** Implement one logical piece at a time in plain, readable code, and avoid adding new libraries without a clear reason.
- **Verify with real output:** Run the code/tests and inspect actual terminal output, API responses, or browser behavior before claiming anything works. If a check fails, diagnose and fix it first.

### Scope Boundaries
The first release is a **product catalog with a guest cart and admin dashboard**—not a full e-commerce checkout platform. Unless explicitly added to scope, do **not** implement:
- Order placement or order history
- Payment gateways
- Shipping/delivery integrations
- Coupons, discounts, or inventory reservation
- Advanced analytics/reporting

### Definition of Done
A feature or milestone is done only when its code is in the right layer, validation and auth checks are in place, it has been run and verified in the local environment, relevant tests pass, and any known limitations are documented.

---

## 8. Final Verification Checklist

Check off items only after actually running and observing them:

- [ ] **Infrastructure:** `docker compose up -d` starts PostgreSQL cleanly, healthcheck passes, named volume persists across restarts, and Alembic migrations apply on a fresh DB.
- [ ] **Seeding:** Admin, 6 categories, and 30+ products seed cleanly; re-running `seed.py` creates no duplicates and preserves edits/passwords.
- [ ] **Backend & Auth:** `GET /api/health` checks real DB connectivity; pagination, filtering, sorting, and CRUD work; signup forces `customer`, cookies/CSRF/rate-limiting work, admin self-delete is blocked, and no secrets leak in responses.
- [ ] **Frontend:** Storefront filters/pagination/details work end-to-end, guest cart persists and handles price/stock changes, admin dashboard CRUD + confirmations work, image fallbacks and responsive layouts work.
- [ ] **Repo & Tests:** `pytest` passes on the isolated test DB, `npm run build` succeeds, `.env`/`.venv/` are gitignored, and `README.md` commands match reality.
