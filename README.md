# LabourConnect: Local Service Marketplace Backend

LabourConnect is a FastAPI-based backend application designed to solve a common problem in local service markets: connecting customers with verified, available workers while keeping data clean, reliable, and secure.

I built this project to practice advanced backend design, focusing heavily on database integrity, secure role-based access, caching, and handling  concurrency issues like race conditions.

---

##  Key Features

- **Role-Based Authentication:** Uses secure JSON Web Tokens (JWT) to separate access between `customers` and `workers`.
- **Smart Profiles:** Keeps application logic clean by isolating user account data from specific worker details (like skills and availability).
- **Skill Mapping:** Implements a many-to-many relationship allowing workers to link multiple skills to their profiles.
- **Job Workflow Engine:** Enforces a strict state machine for bookings (`Pending` → `Accepted` → `In-Progress` → `Completed`).
- **Price Tracking Lock:** Captures and stores the agreed hourly price at the exact moment of booking, making it immune to future worker profile price updates.
- **Safe Review System:** Prevents fraudulent ratings with strict database constraints and lifecycle checks.
- **Race Condition Protection:** Uses advanced database-level row locking to prevent workers from double-booking themselves.

---

##  Tech Stack

| Layer | Technology |
|---|---|
| Framework | FastAPI (Python 3.10+) |
| Database | PostgreSQL with SQLAlchemy ORM |
| Migrations | Alembic |
| Caching | Redis 7 |
| Containerization | Docker & Docker Compose |
| Validation | Pydantic |
| Frontend | React + Vite + Tailwind CSS |

---

##  Key Engineering Decisions & Learning Milestones

### 1. Database Schema & Role Separation

To support a multi-user marketplace, I chose a relational PostgreSQL database. I designed a shared `Users` table for authentication, which links out to a specialized `Workers` table. This keeps queries fast and ensures that a customer cannot accidentally access worker-specific routes or modify worker metrics.

### 2. Job Status State Machine

To avoid messy business logic anomalies (like a worker marking a job as "Completed" before it was even "Accepted"), I built a validation layer inside the status route. It checks the current state against a strict transition matrix before allowing any updates to pass through.

| Current status | Who | Allowed next status |
|---|---|---|
| Pending | Worker | Accepted, Rejected |
| Pending | Customer | Cancelled (soft delete) |
| Accepted | Worker | In-Progress |
| In-Progress | Customer | Completed |

A worker cannot accept a new job while another job is `Accepted` or `In-Progress`.

### 3. Preventing Double-Bookings (The Double Safety Net)

During development, I discovered a  race condition: if a worker has multiple pending jobs on their dashboard and clicks "Accept" on two different tabs at the exact same millisecond, standard application code allows both to be accepted.

To fix this, I implemented a two-layer solution combining Application Locking and a Database Constraint to act as a double safety net.
- **Layer 1: The Code Lock** (`with_for_update()`)
Inside my status update route, I fetch the worker's profile using PostgreSQL's row-locking mechanism

```python

worker_profile = db.query(Worker_profile).filter(
    Worker_profile.user_id == currentUser["id"]
).with_for_update().first()
```
By adding `.with_for_update()`, the second concurrent request is forced to freeze at the front gate before running any Python checks. This is critical because if I only relied on a database crash at the end, the second request might trigger external side-effects (like sending automated SMS alerts) before failing. Locking the row first protects the system from accidental side-effects and lets me return a clean `400 Bad Request` instead of a server crash.
- **Layer 2: The Database  (Partial Unique Index)**
As a final line of defense, I kept the PostgreSQL partial unique index (`idx_one_active_job_per_worker`) active on the database schema. If a future code modification accidentally bypasses the .with_for_update() check, the database index will still intercept the write and reject the duplicate active assignment.

Using both methods ensures clean application handling while making data corruption physically impossible

### 4. Securing the Trust Layer (Ratings)

To stop users from gaming the rating system, I engineered multiple defensive checks:

- **No Ghost Reviews:** Ratings are locked out until the job status explicitly reaches `Completed`.
- **No Self-Promotion:** The system cross-references IDs to ensure a worker cannot create an alternate customer account to rate themselves.
- **One Review per Job:** A PostgreSQL `UniqueConstraint` on the `customer_id` and `job_id` pair ensures a user can never submit multiple reviews for a single task.

### 5. Efficient Read Caching (Cache-Aside Pattern)

Searching for workers by skill and availability is a heavy database read operation. I implemented an asynchronous Redis caching layer to store search results using structured composite keys.

- **Graceful Degradation:** Wrapped the Redis logic in `try/except` blocks so that if the cache service goes down, the app automatically falls back to PostgreSQL without crashing.
- **Performance:** Brought query times down from **67.93 ms** to **5.20 ms** under stress testing.

---

## 🖥️ Frontend (React)

A mobile-first web app built for the existing LabourConnect API, providing separate experiences for customers and workers.

- **Stack:** React with Vite (JavaScript), Tailwind CSS, `react-router-dom`, and a plain `fetch` API client (no UI library).

### Pages

| Route | Who | What it does |
|---|---|---|
| `/` | Public | Worker search with skill, location, and availability filters, pagination, top-rated workers row, worker details modal with reviews, and booking for logged-in customers |
| `/login` | Public | Sign in with email and password |
| `/register` | Public | Create a customer or worker account |
| `/worker/profile` | Worker | Create or edit worker profile, skills, hourly rate, and availability toggle |
| `/worker/jobs` | Worker | Manage incoming requests (accept, decline, start job) |
| `/my-bookings` | Customer | Track bookings, cancel while pending, mark in-progress jobs complete, and rate completed jobs with an optional comment |

### How the Frontend Works with the Backend

- **JWT Auth:** The access token is stored in `localStorage` and sent as a `Bearer` token on authenticated requests.
- **Form-Encoded Login:** `POST /api/v1/auth/login` is sent as `application/x-www-form-urlencoded` (`username` and `password`) as expected by FastAPI's `OAuth2PasswordRequestForm`.
- **Auto-Logout on 401:** Any `401` response on an authenticated call clears the stored token, logs the user out, and redirects to `/login`.
- **State Machine Actions:** Action buttons follow the job state machine (`Pending` → `Accepted` → `In-Progress` → `Completed`, plus `Declined`).
- **Locked Price:** Bookings display the `agreed_price` locked at booking time.
- **Busy Worker Guard:** A worker with an active (`Accepted` or `In-Progress`) job cannot accept another request.
- **Error Handling:** Backend error responses are surfaced using the API's `message` field.

### Endpoints Added for the Frontend

- `GET /api/v1/skills` — Public list of available skills (with idempotent startup seeding if empty).
- `GET /api/v1/auth/me` — Returns the currently authenticated user's profile.
- `GET /api/v1/workers/me` — Returns the logged-in worker's own profile.
- `GET /api/v1/jobs/mine` — Returns jobs belonging to the logged-in customer or worker.
- **Review Comments:** `POST /api/v1/jobs/rating/{job_id}` accepts an optional `comment`, and `GET /api/v1/jobs/worker/{worker_id}/reviews` returns `customer_name` and `comment`.

> **Caching Note:** Search results are cached in Redis, and the cache is cleared when worker profiles, job statuses, or ratings change.

<!-- Add screenshots here: docs/screenshots/ -->

---

##  Automated Testing Suite

I wrote an integration testing suite using **Pytest** and FastAPI's `TestClient` to ensure future changes don't break core workflows. The suite covers 8 critical end-to-end pipelines:

| # | Test | What It Covers |
|---|---|---|
| 1 | `test_api_health_check` | Verifies API and database connections are live |
| 2 | `test_user_registration_success` | Tests password hashing and validation during sign-up |
| 3 | `test_user_login_success` | Validates JWT token generation and expiry mechanics |
| 4 | `test_update_worker_profile_success` | Tests skill tagging and marketplace visibility |
| 5 | `test_job_booking_success` | Confirms customers can successfully dispatch bookings |
| 6 | `test_job_status_update_success` | Tests the strict job lifecycle states |
| 7 | `test_create_job_rating_success` | Ensures reviews open only after a successful completion |
| 8 | `test_job_deletion_and_safety_rules` | Confirms soft-deletes work and blocks unauthorized deletions |

### Running the Tests Locally

Since everything is containerized, you can run the full test suite with a single command:

```bash
docker compose exec api pytest test_main.py -v -s
```

---

##  How To Run

### 1. Setup Environment File

Create a `.env` file in the root directory:

```env
DATABASE_URL=postgresql://user_name:your_password@db:5432/db_name
SECRET_KEY=your_super_secret_jwt_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

> **CORS Note:** The backend also reads an optional `CORS_ORIGINS` variable (comma-separated, default `http://localhost:5173`), which must include the frontend's address.

### 2. Launch Containers

```bash
docker compose up --build
```

Once the containers are healthy, access the interactive Swagger documentation at:

👉 **http://localhost:8000/docs**

### 3. Run the Frontend

Requires **Node.js 18+**:

```bash
cd frontend
npm install
npm run dev
```

The app opens at **http://localhost:5173**. You can configure the API base URL via `VITE_API_URL` (default `http://localhost:8000/api/v1`; see `frontend/.env.example`), and customize the currency label via `CURRENCY_LABEL` in `frontend/src/config.js`.

---

## ✍️ The Docker Chronicles

This project serves as a practical foundation for a technical blog series exploring containerization, databases, and clean code. Check out my latest articles on [Dev.to](https://dev.to/fjr) and [Hashnode](https://hashnode.com/@fjr).

---

**Built by Fajar** — a backend engineer focused on Python and distributed systems.
Find me on GitHub: [github.com/syeda-fajar](https://github.com/syeda-fajar)
