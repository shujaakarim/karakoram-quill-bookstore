# Shuja Book Store

A full-stack online bookstore and catalog app built with **FastAPI**, **PostgreSQL 16**, **SQLAlchemy 2.x + Alembic**, and **React + Vite + Tailwind CSS**.

Visitors can browse, search, filter, and sort books or manage a guest shopping cart without creating an account. Authenticated admins get a dashboard for managing books, categories, and registered users.

## Prerequisites

Make sure you have the following installed locally:

- **Docker Desktop** (with Docker Compose)
- **Python 3.11+**
- **Node.js 18+** and **npm**
- **Git**

## Getting Started

### 1. Configure Environment & Start PostgreSQL

Copy the backend environment template and fill in your local database credentials and a strong random `SECRET_KEY`:

```powershell
Copy-Item backend\.env.example backend\.env
```

> **Note:** `backend/.env` is ignored by Git—never commit real credentials.

Start the PostgreSQL 16 container from the repository root and wait for its healthcheck:

```powershell
docker compose --env-file backend/.env up -d --wait
```

You can double-check that `shuja_bookstore_db` is healthy and listening on port `5434`:

```powershell
docker compose --env-file backend/.env ps
```

### 2. Set Up and Run the Backend

Move into `backend/`, create a virtual environment, and install the Python dependencies:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Apply the Alembic migrations and run the seed script (this safely creates the admin user from `backend/.env`, 6 book categories, and 30 sample books without duplicating data on repeat runs):

```powershell
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m app.db.seed
```

Start the FastAPI development server:

```powershell
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

### 3. Set Up and Run the Frontend

In a new terminal, install the npm packages and start Vite:

```powershell
cd frontend
npm install
npm run dev
```

## Local URLs

Once both servers are running:

- **Storefront:** http://localhost:5173
- **API Health Check:** http://localhost:8000/api/health
- **Interactive API Docs (Swagger):** http://localhost:8000/docs

## Running Tests & Build Checks

Backend tests use `pytest` against a separate `shuja_book_store_test` database (make sure PostgreSQL is running first):

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

To verify that the frontend bundles cleanly for production:

```powershell
cd frontend
npm run build
```

## Stopping the Environment

Stop the FastAPI and Vite dev servers with `Ctrl+C` in their terminals. To stop PostgreSQL while keeping your data intact in the `postgres_data` volume, run from the repo root:

```powershell
docker compose --env-file backend/.env down
```

## Project Layout

```text
personal_store_web/
├── .gitignore
├── docker-compose.yml
├── persona_store_rules.md     # Engineering & security guardrails
├── project_prompt.md          # Full application specification
├── README.md
├── backend/
│   ├── .env                   # Local secrets (gitignored)
│   ├── .env.example           # Environment template
│   ├── .venv/                 # Python virtualenv (gitignored)
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── alembic.ini
│   ├── alembic/versions/      # Database migrations
│   ├── tests/                 # Pytest suite
│   └── app/
│       ├── main.py            # FastAPI app, CORS, health route
│       ├── core/              # config.py, security.py, deps.py
│       ├── db/                # database.py, models.py, seed.py
│       ├── schemas/           # Pydantic v2 schemas
│       └── routers/           # auth, products, categories, users, admin
└── frontend/
    ├── .env.example
    ├── package.json
    ├── index.html
    ├── public/
    │   └── placeholder-book.svg
    └── src/
        ├── api/client.js      # Centralized API client
        ├── context/           # AuthContext, CartContext, ToastContext
        ├── components/        # Navbar, Footer, ProductCard, CartDrawer, etc.
        └── pages/             # Home, ProductDetail, Login, Signup, Profile, AdminDashboard
```
