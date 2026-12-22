# NexusBlog — Scalable Blogging & Subscription Backend

A production-ready, modular REST API built with **TypeScript**, **Express.js**, **Prisma ORM**, **PostgreSQL**, and **Stripe**, featuring role-based access control (RBAC), JWT authentication with refresh tokens, premium content gating, and comprehensive automated testing (**84 passing tests**).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Runtime & Language** | Node.js, TypeScript |
| **Web Framework** | Express.js |
| **Database & ORM** | PostgreSQL, Prisma ORM |
| **Authentication** | JWT (Access + Refresh Tokens), `bcryptjs`, `cookie-parser` |
| **Payments** | Stripe Checkout & Webhooks |
| **Validation & Security** | Zod, Helmet, CORS, `express-rate-limit` |
| **Testing** | Vitest, Supertest |

---

## System Design & Architecture

NexusBlog follows a **modular, layered architecture** (`Routes → Middleware → Controller → Service → Prisma/External SDKs`) with centralized error handling and strict request validation.

```mermaid
flowchart LR
    Client["Client / Frontend"] --> Security["Helmet, CORS, Rate Limiter"]
    Security --> Router["Express Router (/api/*)"]
    Router --> Auth["Auth & RBAC Middleware"]
    Auth --> Validate["Zod Request Validation"]
    Validate --> Controller["Module Controller"]
    Controller --> Service["Module Service"]
    Service --> Prisma["Prisma ORM (PostgreSQL)"]
    Service --> Stripe["Stripe API & Webhooks"]
    Controller -.-> ErrorHandler["Global Error Handler"]
```

### Core Modules (`src/modules/`)
* **`auth`**: JWT login, refresh token rotation, and account status enforcement.
* **`user`**: Registration, profile management, and admin user deletion.
* **`post`**: CRUD, search, tag filtering, sorting (`popular`, `latest`), and pagination.
* **`comment`**: Nested post comments, author/admin permissions, and admin moderation.
* **`bookmark` & `reaction`**: Toggleable user bookmarks and typed reactions (`LIKE`, `LOVE`, etc.).
* **`subscription` & `premium`**: Stripe Checkout session creation, webhook signature verification, subscription lifecycle sync, and premium content gating.

---

## Database Schema (ERD)

![NexusBlog Entity Relationship Diagram](./docs/erd.webp)

---

## Testing & Quality Assurance

The project includes **84 automated tests** (**48 unit tests** + **36 integration tests**) using **Vitest** and **Supertest**.

For full setup instructions, environment configuration (`TEST_DATABASE_URL`), and test conventions, see the **[Testing Guide](./test/README.md)**.

### Unit Tests (`npm run test:unit`)
* **8/8 test files passed (48/48 tests)** — isolated service-layer tests following the Arrange–Act–Assert (AAA) pattern with mocked external dependencies.

![Unit Test Results](./docs/unit-tests.png)

### Integration Tests (`npm run test:integration`)
* **8/8 test files passed (36/36 tests)** — end-to-end Express + PostgreSQL API tests covering valid flows, Zod validation errors, authentication/RBAC, and error handling.

![Integration Test Results](./docs/integration-tests.png)

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Set `DATABASE_URL`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `TEST_DATABASE_URL` in `.env`.
3. **Run database migrations:**
   ```bash
   npx prisma migrate dev
   ```
4. **Start the development server:**
   ```bash
   npm run dev
   ```
5. **Run tests:**
   ```bash
   npm run test:unit
   npm run test:integration
   ```
