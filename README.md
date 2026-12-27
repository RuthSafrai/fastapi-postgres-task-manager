# Team Task Manager

A full-stack app for managing development team projects, tasks, and comments.
The **REST API** is built with **FastAPI**, **PostgreSQL**, **SQLAlchemy**, and **Alembic**; the **web client** is built with **React** and **Vite**.
Features **JWT authentication with refresh tokens**, **Role-Based Access Control (RBAC)** on both server and client, filtering, pagination, and database schema migrations.

---

## Key Features

### Server (API)
- **JWT Authentication:** OAuth2 password flow (`POST /auth/login`) supporting login via either **username** or **email**, with `bcrypt` password hashing.
- **Refresh Tokens:** Short-lived access tokens (15 min) plus long-lived refresh tokens (7 days), exchanged via `POST /auth/refresh` with token rotation. A `type` claim prevents using a refresh token as an access token.
- **Role-Based Access Control (RBAC):** Fine-grained permissions for **Admin**, **Secretary**, and **Developer** roles, including resource ownership checks.
- **Projects, Tasks & Comments:** Full CRUD for tasks, project assignment, task status/priority validation via Enums, and task-scoped comments with automatic cascade deletion.
- **Filtering & Pagination:** Filter tasks by status, priority, assignee, or project, with `skip` and `limit` pagination across list endpoints.
- **Database Migrations:** Managed with **Alembic** and SQLAlchemy ORM.
- **CORS:** Configurable allowed origins for the web client.

### Client (React)
- **Login page** (username or email) and **logout** button.
- **Automatic JWT handling:** the token is attached to every request; when it expires (or the server returns `401`), the client refreshes it and retries the request transparently.
- **Client-side permissions:** the user's role is read from the JWT, and buttons/pages are shown only when allowed (e.g. a secretary sees no edit button; a developer can edit only their own tasks).
- **Automatic logout** after 15 minutes of inactivity, with a 1-minute warning dialog. Shared across browser tabs.
- **Error pages:** `401` (redirects to login), `403` (forbidden), `404` (not found).
- **Pages:** tasks (filters & pagination), task details with comments, create/edit task, projects, users.

---

## Tech Stack

- **Backend:** FastAPI, Uvicorn
- **Database & ORM:** PostgreSQL, SQLAlchemy 2.x, Alembic
- **Validation:** Pydantic v2 (`EmailStr`, Enums, custom validators)
- **Security:** `python-jose` (HS256 JWT), `bcrypt`, `python-dotenv`
- **Frontend:** React 19, React Router 7, Axios, Vite

---

## Project Structure

```text
├── client/                    # React web client (Vite)
│   ├── src/
│   │   ├── api/               # Axios client (JWT + auto refresh), endpoints, token storage
│   │   ├── auth/              # Auth context, route guards, permissions, idle timeout
│   │   ├── components/        # Layout (nav + logout), idle logout dialog, UI helpers
│   │   ├── hooks/             # Data fetching & API error handling
│   │   └── pages/             # Login, Tasks, Task details/form, Projects, Users, 401/403/404
│   ├── .env.example           # Client environment variables template
│   └── vite.config.js         # Dev server + /api proxy to FastAPI
├── server/                    # FastAPI REST API
│   ├── alembic/
│   │   ├── versions/          # Database migration scripts
│   │   └── env.py             # Alembic environment configuration
│   ├── alembic.ini            # Alembic settings
│   ├── auth.py                # Login & refresh endpoints, JWT bearer dependency & role guards
│   ├── create_admin.py        # CLI script to bootstrap or promote an admin user
│   ├── create_db.py           # Initial table creation helper
│   ├── database.py            # SQLAlchemy engine, SessionLocal & get_db dependency
│   ├── enums.py               # Role, TaskStatus, and TaskPriority enums
│   ├── main.py                # Application routes (Users, Projects, Tasks, Comments) & CORS
│   ├── models.py              # SQLAlchemy ORM models
│   ├── permissions.py         # Ownership and role-based permission helpers
│   ├── schemas.py             # Pydantic request/response schemas
│   ├── security.py            # Password hashing, access & refresh token encoding/decoding
│   ├── Dockerfile             # API image
│   ├── docker-compose.yml     # API + PostgreSQL services
│   ├── requirements.txt       # Python dependencies
│   ├── sample.env             # Environment variables template
│   └── test_main.http         # Sample HTTP requests
└── README.md
```

---

## Setup & Installation

Run the commands in steps 1–5 in the same terminal. After step 1, they all run from the `server/` directory.

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/RuthSafrai/fastapi-postgres-task-manager.git
cd fastapi-postgres-task-manager/server
python -m venv .venv
source .venv/bin/activate    # Windows PowerShell: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Copy `sample.env` to `.env` and fill in your values:

```bash
cp sample.env .env
```

```env
DATABASE_URL=postgresql://user:password@localhost:5432/task_manager_db
SECRET_KEY=your-secret-key
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
CORS_ORIGINS=http://localhost:5173
```

| Variable | Default | Description |
|----------|---------|-------------|
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `15` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh token lifetime |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated list of allowed client origins |

### 3. Initialize the Database

- **For a fresh database:**
  ```bash
  python create_db.py
  alembic stamp head
  ```
- **For an existing database (applying schema updates):**
  ```bash
  alembic upgrade head
  ```

### 4. Create the First Admin User

Since creating users via the API requires an `admin` account, run the interactive CLI helper to create your first admin (or promote an existing user):

```bash
python create_admin.py
```

### 5. Run the Server

```bash
uvicorn main:app --reload
```

Interactive API documentation (Swagger UI) is available at:
**http://127.0.0.1:8000/docs**

### 6. Run the Client

Requires **Node.js 20.19+ or 22.12+**. In a second terminal, from the repository root:

```bash
cd client
npm install
npm run dev
```

Open **http://localhost:5173**. In development, Vite proxies requests from `/api` to the FastAPI server at `http://127.0.0.1:8000`, so no CORS setup is needed.

Optional client settings (copy `client/.env.example` to `client/.env`):

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `/api` | API base URL |
| `VITE_IDLE_TIMEOUT_MINUTES` | `15` | Automatic logout after this many minutes of inactivity |

To build for production: `npm run build` (output in `client/dist/`).

---

## Run with Docker

Docker runs the API and PostgreSQL. Run these commands from the `server/` directory. The client runs separately (see step 6 above).

1. Copy `sample.env` to `.env` and fill in the values.
2. Start the app:

   ```bash
   docker compose up --build
   ```

3. Create an admin user (in a second terminal):

   ```bash
   docker compose exec api python create_admin.py
   ```

4. Open http://localhost:8000/docs

---

## Authentication Flow

1. **Login:** `POST /auth/login` returns an `access_token` (15 min) and a `refresh_token` (7 days).
2. **Requests:** the client sends `Authorization: Bearer <access_token>` with every request.
3. **Refresh:** when the access token expires, the server returns `401`. The client calls `POST /auth/refresh` with the refresh token, receives a new token pair, and retries the original request. Concurrent `401`s share a single refresh request.
4. **Session end:** if the refresh token is invalid or expired, the client shows the `401` page and redirects to login.
5. **Inactivity:** after 15 minutes without user activity, the client logs out automatically.

The access token payload contains `sub` (user id), `role`, `username`, and `type`. The client uses `role` **only to show or hide UI**; the server re-checks permissions against the database on every request.

> **Note:** tokens are stateless, so logout clears them on the client only. Server-side revocation would require storing refresh tokens in the database.

---

## Roles & Permissions

| Role | Users | Projects | Tasks | Comments |
|------|-------|----------|-------|----------|
| **`admin`** | Full CRUD (blocks deletion if user has tasks/comments) | Create & read all | Full CRUD & reassign across all users | Read & post on any task |
| **`secretary`** | Read all | Read all | Read-only across all tasks | Read-only across all tasks |
| **`developer`** | Read own profile | Read projects with assigned tasks | Create for self; read/update/delete own tasks | Read & post on own tasks |

The client mirrors these rules (`client/src/auth/permissions.js`), so actions a user isn't allowed to perform are hidden in the UI.

---

## API Endpoints

All endpoints except `POST /auth/login` and `POST /auth/refresh` require a valid `Authorization: Bearer <token>` header.

### Auth
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/auth/login` | Authenticate with `username` (or `email`) & `password` to receive an access token and a refresh token | Public |
| `POST` | `/auth/refresh` | Exchange `{ "refresh_token": "..." }` for a new token pair | Public (valid refresh token) |
| `GET` | `/auth/me` | Get the currently authenticated user's profile | Authenticated |

### Users
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/users` | Create a new user | Admin |
| `GET` | `/users` | List users (supports `skip`, `limit`) | Admin/Secretary (all), Developer (self) |
| `GET` | `/users/{user_id}` | Get user details by ID | Admin/Secretary, or self |
| `DELETE` | `/users/{user_id}` | Delete user (`409` if user has tasks or comments) | Admin |

### Projects
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/projects` | Create a new project | Admin |
| `GET` | `/projects` | List projects (supports `skip`, `limit`) | Admin/Secretary (all), Developer (assigned) |
| `GET` | `/projects/{project_id}` | Get project details by ID | Admin/Secretary, or Developer with task in project |

### Tasks
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/tasks` | Create a new task | Admin, Developer (self only) |
| `GET` | `/tasks` | List tasks with filters (`status_filter`, `priority`, `user_id`, `project_id`) & pagination (`skip`, `limit`) | Admin/Secretary (all), Developer (own) |
| `GET` | `/tasks/{task_id}` | Get task details by ID | Admin/Secretary, or task owner |
| `PUT` | `/tasks/{task_id}` | Partially update a task | Admin, or task owner |
| `DELETE` | `/tasks/{task_id}` | Delete a task (cascades its comments) | Admin, or task owner |

### Comments
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/tasks/{task_id}/comments` | Add a comment to a task (author is set automatically from JWT) | Admin, or task owner |
| `GET` | `/tasks/{task_id}/comments` | List comments on a task ordered chronologically (supports `skip`, `limit`) | Admin/Secretary, or task owner |

---

## Data Model

- **`users`**: `id`, `name`, `username` (unique), `email` (unique), `password` (hashed), `role` (`admin` / `secretary` / `developer`), `is_active`, `created_at`
- **`projects`**: `id`, `name`, `description`, `created_at`
- **`tasks`**: `id`, `title`, `description`, `status` (`todo` / `in_progress` / `done`), `priority` (`low` / `medium` / `high`), `due_date`, `estimated_hours`, `user_id` (FK), `project_id` (FK), `created_at`
- **`comments`**: `id`, `content`, `task_id` (FK, `ON DELETE CASCADE`), `user_id` (FK), `created_at`

## Screenshots
Link to a file with screenshots: https://docs.google.com/document/d/1euBEiGFmAj22KOsGQjDd7V_0OVNRXh70ITh1k0MGdNo/edit?usp=sharing
