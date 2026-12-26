<!-- 1. Repository Banner -->
![NexusBlog Banner](docs/NexusBlog_Banner.jpeg)

<div align="center">
  <h1>🚀 NexusBlog</h1>
  <p><strong>A production-ready blogging &amp; subscription backend built with TypeScript, Express, Prisma, Supabase (PostgreSQL), Redis, and Stripe — featuring automated CI/CD (GitHub Actions &amp; Render), Docker, Swagger API docs, and 84 passing automated tests.</strong></p>

  <p>
    <a href="https://github.com/arFaisal043/NexusBlog/actions/workflows/ci.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/arFaisal043/NexusBlog/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI" alt="CI Status" />
    </a>
    <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Express.js-5.x-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
    <img src="https://img.shields.io/badge/Prisma-7.x-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
    <img src="https://img.shields.io/badge/Docker-Render-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
    <img src="https://img.shields.io/badge/Vitest-84%20Passing-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  </p>
</div>

> **Engineering Highlights:**
> * **CI/CD Pipeline:** Automated GitHub Actions CI (`test:unit` + TypeScript build) with Continuous Deployment to **Render** via multi-stage **Docker**.
> * **Automated Testing:** **84 passing tests** (**48 unit** + **36 integration**) using **Vitest** and **Supertest**.
> * **Performance:** **~60.3x faster** popular posts endpoint (`977 ms → 16 ms`) using **Redis** caching, verified with **Autocannon**.
> * **Production Stack:** **Supabase (PostgreSQL)**, **Render Key Value (Redis)**, **Stripe Webhooks**, **JWT + RBAC**, and **Swagger UI**.

---

<!-- 3. Live Demo / API Base URL -->
## 🌐 Live Demo / API Base URL

* **Production API (Render):** [https://nexusblog-5irt.onrender.com](https://nexusblog-5irt.onrender.com)
* **Live Swagger API Docs:** [https://nexusblog-5irt.onrender.com/api-docs](https://nexusblog-5irt.onrender.com/api-docs)
* **Project Walkthrough Video (YouTube):** [Watch 1-Minute Overview](https://youtube.com/shorts/8MAaJ3uN25g)
* **Local API Base URL:** `http://localhost:5000` (`http://localhost:5000/api-docs`)

---

<!-- 4. Table of Contents -->
## 📑 Table of Contents

- [Tech Stack](#-tech-stack)
- [System Architecture Diagram](#-system-architecture-diagram)
- [Use Case Diagram](#-use-case-diagram)
- [Database Schema (ERD)](#-database-schema-erd)
- [Key Engineering Features](#-key-engineering-features)
  - [Case Study: Scaling Popular Posts with Redis](#-case-study-scaling-get-apipostspopular-with-redis)
- [Folder Structure](#-folder-structure)
- [Installation & Local Setup](#-installation--local-setup)
- [Docker Setup](#-docker-setup)
- [Environment Variables (.env.example)](#-environment-variables-envexample)
- [API Endpoints & Documentation](#-api-endpoints--documentation)
- [Request & Response Examples](#-request-and-response-examples)
- [Running Tests](#-running-tests)
- [CI/CD & Deployment](#-cicd--deployment)
- [Roadmap / Future Improvements](#-roadmap--future-improvements)
- [License](#-license)

---

<!-- 5. Tech Stack -->
## 🛠 Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Runtime & Language** | Node.js, TypeScript |
| **Web Framework** | Express.js |
| **Database & ORM** | Supabase (PostgreSQL), Prisma ORM (`@prisma/adapter-pg`) |
| **Caching** | Redis (`ioredis` / Render Key Value) |
| **Authentication** | JWT (Access + Refresh Tokens), `bcryptjs`, `cookie-parser` |
| **Payments** | Stripe Checkout & Webhooks |
| **API Documentation** | Swagger / OpenAPI 3.0 (`swagger-jsdoc`, `swagger-ui-express`), Markdown Spec |
| **Validation & Security** | Zod, Helmet, CORS, `express-rate-limit` |
| **Testing** | Vitest, Supertest |
| **CI/CD & Containerization** | GitHub Actions, Docker (Multi-stage), Docker Compose, Render |

---

<!-- 6. System Architecture Diagram -->
## 🏗 System Architecture Diagram

NexusBlog follows a **modular, layered architecture** (`Routes → Middleware → Controller → Service → Prisma/Redis/Stripe`) deployed via **GitHub Actions CI** and **Docker on Render**, backed by **Supabase (PostgreSQL)** and **Render Key Value (Redis)**.

```mermaid
flowchart LR
    Client["Client / Swagger UI"] --> Render["Render Web Service (Docker)"]
    Render --> Security["Helmet, CORS, Rate Limiter"]
    Security --> Router["Express Router (/api/*)"]
    Router --> Auth["Auth & RBAC Middleware"]
    Auth --> Validate["Zod Request Validation"]
    Validate --> Controller["Module Controller"]
    Controller --> Service["Module Service"]
    Service --> Redis["Redis Cache (Render Key Value)"]
    Service --> Prisma["Prisma ORM (Supabase PostgreSQL)"]
    Service --> Stripe["Stripe API & Webhooks"]
    Controller -.-> ErrorHandler["Global Error Handler"]
```

---

<!-- 7. Use Case Diagram -->
## 🧩 Use Case Diagram

![NexusBlog Use Case Diagram](docs/use-case-diagram.jpg)

---

<!-- 7. Database Schema (ERD) -->
## 🗄 Database Schema (ERD)

![NexusBlog Entity Relationship Diagram](docs/NexusBlog_ERD.webp)

---

<!-- 8. Key Engineering Features -->
## ⚡ Key Engineering Features

* **Authentication & RBAC:** JWT access/refresh token rotation with role-based access control (`USER`, `AUTHOR`, `ADMIN`).
* **Stripe Subscription & Premium Gating:** Checkout session creation, webhook signature verification (`checkout.session.completed`, `customer.subscription.updated/deleted`), and premium content middleware.
* **Redis Caching (~60x Faster Popular Posts):** `GET /api/posts/popular` is cached in Redis (`popular-posts:${timeframe}:${limit}`, 60s TTL).

### 📖 Case Study: Scaling `GET /api/posts/popular` with Redis
* **The Problem:** `GET /api/posts/popular` is a high-traffic read endpoint that ranks posts using a weighted **Popularity Score** (`views × 1.0 + comments × 2.0 + likes × 3.0`, prioritizing intentional engagement). Computing these aggregations and sorting on every request took **~977 ms** on average (`49.9 req/s`).
* **The Solution:** Instead of caching blindly, I targeted this read-heavy, computation-heavy endpoint where a 60-second eventual consistency window is acceptable, caching results in **Redis (`ioredis`)** by `popular-posts:${timeframe}:${limit}` (`EX 60`).
* **The Result:** Throughput jumped **~60.3x** (`49.9` → `3,009.1 req/s`) and average latency dropped by **98.3%** (`977.45 ms` → `16.15 ms`).

### Redis Performance Benchmark (`autocannon -c 50 -d 10`)

| Metric | Without Redis (PostgreSQL) | With Redis (Cached) | Improvement |
| :--- | :--- | :--- | :--- |
| **Avg Req/Sec** | `49.9 req/s` | `3,009.1 req/s` | **~60.3x higher** |
| **Total Requests (10s)** | `549` | `30k` | **~54.6x more** |
| **Avg Latency** | `977.45 ms` | `16.15 ms` | **98.3% faster** |
| **p99 Latency** | `1,640 ms` | `34 ms` | **97.9% faster** |

| Without Redis (PostgreSQL) | With Redis (Cached) |
| :---: | :---: |
| ![Without Redis](./docs/benchmark-without-redis.png) | ![With Redis](./docs/benchmark-with-redis.png) |

---

<!-- 9. Folder Structure -->
## 📁 Folder Structure

```text
NexusBlog/
├── .github/workflows/ci.yml    # GitHub Actions CI pipeline
├── docs/                       # ERD, benchmark, and test result screenshots
├── API_DOCUMENTATION.md        # Full API input/output specification & tester accounts
├── prisma/                     # Prisma schema, migrations & seed.ts
├── src/
│   ├── config/                 # Environment & Swagger configuration
│   ├── lib/                    # Prisma, Redis, and Stripe clients
│   ├── middleware/             # Auth, RBAC, Zod validation, rate limiter, error handler
│   ├── modules/                # Feature modules (auth, user, post, comment, bookmark, reaction, subscription, premium)
│   ├── utils/                  # JWT, pagination, customError, catchAsync, response helpers
│   ├── app.ts                  # Express app setup
│   └── server.ts               # Server entry point
├── test/
│   ├── README.md               # Detailed testing documentation
│   ├── unit/                   # 8 unit test suites (48 tests)
│   └── integration/            # 8 integration test suites (36 tests)
├── Dockerfile
├── docker-compose.yml
└── package.json
```

---

<!-- 10. Installation & Local Setup -->
## 💻 Installation & Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/arFaisal043/NexusBlog.git
   cd NexusBlog
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values.
4. **Run Prisma migrations & seed tester accounts:**
   ```bash
   npx prisma migrate dev
   npm run seed
   ```
5. **Start the development server:**
   ```bash
   npm run dev
   ```

---

<!-- 11. Docker Setup -->
## 🐳 Docker Setup

Run the entire stack (**App + PostgreSQL + Redis**) locally with a single command:

```bash
docker compose up -d --build
```

* Uses a **multi-stage `Dockerfile`** (`node:20-alpine`, non-root `USER node`).
* Automatically runs `npx prisma migrate deploy` on startup.
* Persists PostgreSQL (`pgdata`) and Redis (`redisdata`) volumes with healthchecks.

---

<!-- 12. Environment Variables (.env.example) -->
## 🔐 Environment Variables (`.env.example`)

```env
PORT=5000
DATABASE_URL="postgresql://postgres:password@localhost:5432/nexusblog?schema=public"
TEST_DATABASE_URL="postgresql://postgres:password@localhost:5432/nexusblog_test?schema=public"
REDIS_URL="redis://localhost:6379"

JWT_SECRET_KEY="your_jwt_secret"
JWT_EXPIRES_IN="1d"
JWT_REFRESH_SECRET_KEY="your_refresh_secret"
JWT_REFRESH_EXPIRES_IN="7d"

BCRYPT_SALT_ROUNDS=10
APP_URL="http://localhost:3000"

STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRODUCTS_PRICE_ID="price_..."
```

---

<!-- 13. API Endpoints & Documentation -->
## 📚 API Endpoints & Documentation

* **Live Swagger (OpenAPI 3.0):** [https://nexusblog-5irt.onrender.com/api-docs](https://nexusblog-5irt.onrender.com/api-docs)
* **Full Input/Output Spec:** [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)

### Default Tester Accounts (`npm run seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin@nexusblog.com` | `Admin@1234` |
| **USER** | `user@nexusblog.com` | `User@1234` |

| Module | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | `POST /login`, `POST /refresh-token` |
| **Users** | `/api/users` | `POST /register`, `GET /me`, `PUT /my-profile`, `DELETE /:id` |
| **Posts** | `/api/posts` | `POST /`, `GET /`, `GET /popular`, `GET /:postId`, `PATCH /:postId`, `DELETE /:postId` |
| **Comments** | `/api/comments` | `POST /`, `GET /author/:authorId`, `PATCH /:commentId`, `DELETE /:commentId` |
| **Bookmarks** | `/api/bookmarks` | `POST /posts/:postId`, `GET /` |
| **Reactions** | `/api/reactions` | `POST /posts/:postId` |
| **Subscription** | `/api/subscription` | `POST /create-checkout-session`, `GET /subscription-status`, `POST /cancel`, `POST /webhook` |
| **Premium** | `/api/premium` | `GET /` |

---

<!-- 14. Request & Response Examples -->
## 📬 Request and Response Examples

### Login (`POST /api/auth/login`)
**Request:**
```json
{
  "email": "user@nexusblog.com",
  "password": "User@1234"
}
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "User Login Successfully!",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Popular Posts (`GET /api/posts/popular`)
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Popular posts retrieved successfully!",
  "data": {
    "timeframe": "all",
    "limit": 10,
    "data": []
  }
}
```

---

<!-- 15. Running Tests -->
## 🧪 Running Tests

The project includes **84 automated tests** (**48 unit tests** + **36 integration tests**). See [test/README.md](./test/README.md) for full details.

```bash
npm run test:unit          # Run all 48 unit tests
npm run test:integration   # Run all 36 integration tests
```

| Unit Tests (8/8 Files, 48/48 Passed) | Integration Tests (8/8 Files, 36/36 Passed) |
| :---: | :---: |
| ![Unit Tests](./docs/unit-tests.png) | ![Integration Tests](./docs/integration-tests.png) |

---

<!-- 16. Deployment -->
## 🚀 CI/CD & Deployment

* **Continuous Integration (GitHub Actions):** [.github/workflows/ci.yml](./.github/workflows/ci.yml) automatically runs `npm ci`, `npx prisma generate`, `npm run test:unit`, and `npm run build` on every push/PR to `main`.
* **Continuous Deployment (Render + Supabase + Redis):**
  * **Compute:** Deployed as a Docker Web Service on **Render** (`https://nexusblog-5irt.onrender.com`) using [Dockerfile](./Dockerfile).
  * **Database:** Hosted on **Supabase (PostgreSQL)** via Session Pooler.
  * **Cache:** Hosted on **Render Key Value (Redis)**.

---

<!-- 17. Roadmap / Future Improvements -->
## 🗺 Roadmap / Future Improvements

* [ ] Add cache invalidation on post/reaction/comment mutations
* [ ] Run integration tests in GitHub Actions with a PostgreSQL service container
* [ ] Add email notifications & password reset flow
* [ ] Add API request/response logging & monitoring (e.g., Sentry / Pino)

---