# NexusBlog Testing Guide

This directory contains the automated **Unit** and **Integration** test suites for the NexusBlog backend, built with **Vitest**, **Supertest**, and **TypeScript**.

---

## Folder Structure

```text
test/
├── README.md
├── unit/                                  # Isolated service-layer unit tests (mocked dependencies)
│   ├── auth.service.test.ts
│   ├── bookmark.service.test.ts
│   ├── comment.service.test.ts
│   ├── post.service.test.ts
│   ├── premium.service.test.ts
│   ├── reaction.service.test.ts
│   ├── subscription.service.test.ts
│   └── user.service.test.ts
└── integration/                           # End-to-end Express + Prisma API tests
    ├── setup.ts                           # Test DB config, cleanup, and auth helpers
    ├── auth.integration.test.ts
    ├── bookmark.integration.test.ts
    ├── comment.integration.test.ts
    ├── post.integration.test.ts
    ├── premium.integration.test.ts
    ├── reaction.integration.test.ts
    ├── subscription.integration.test.ts
    └── user.integration.test.ts
```

---

## Prerequisites

1. **Install dev dependencies** (if not already installed):
   ```bash
   npm install -D vitest supertest @types/supertest
   ```
2. **Configure a separate test database** for integration tests:
   Set `TEST_DATABASE_URL` in your environment (or `.env.test`) so integration tests do not touch your development database:
   ```env
   TEST_DATABASE_URL="postgresql://user:password@localhost:5432/nexusblog_test?schema=public"
   ```
   Ensure Prisma migrations are applied to the test database before running integration tests:
   ```bash
   npx prisma migrate deploy
   ```

---

## Running Tests

| Command | Description |
| :--- | :--- |
| `npm test` | Run all unit and integration tests |
| `npm run test:unit` | Run all unit tests (`vitest run test/unit`) |
| `npm run test:integration` | Run all integration tests sequentially (`vitest run test/integration --no-file-parallelism`) |

Run a single test file:
```bash
npx vitest run test/unit/auth.service.test.ts
```

---

## Test Suites

### Unit Tests (`test/unit/`)
Unit tests follow the **Arrange–Act–Assert (AAA)** pattern and mock external dependencies (`prisma`, `stripe`, `bcryptjs`, `jwt`, `config`) so each test runs fast and independently.

* **Auth** (`auth.service.test.ts`): `loginUserService`, `refreshTokenService`
* **User** (`user.service.test.ts`): `registerUserService`, `getMyProfileFromDB`, `updateMyProfileIntoDB`, `deleteUserFromDB`
* **Subscription** (`subscription.service.test.ts`): `createCheckoutSession`, `handleWebhook`, `getSubscriptionStatus`, `cancelSubscription`
* **Post** (`post.service.test.ts`): `createPost`, `getAllPosts`
* **Comment** (`comment.service.test.ts`): `createComment`, `updateComment`, `deleteComment`
* **Bookmark** (`bookmark.service.test.ts`): `toggleBookmark`, `getMyBookmarks`
* **Reaction** (`reaction.service.test.ts`): `toggleReaction`
* **Premium** (`premium.service.test.ts`): `GetPremiumContent`

### Integration Tests (`test/integration/`)
Integration tests exercise the full Express request/response lifecycle (routing, middleware, Zod validation, controllers, services, and PostgreSQL via Prisma) using **Supertest**. Stripe is mocked in `subscription.integration.test.ts` to avoid live API calls.

* **`setup.ts`**:
  * Switches `DATABASE_URL` to `TEST_DATABASE_URL` when provided.
  * `cleanDatabase()` deletes records in foreign-key-safe order (`reaction` → `bookmark` → `comment` → `post` → `subscription` → `profile` → `user`) before each test and after all tests.
  * `createTestUserAndLogin()` registers and logs in a test user, returning `{ user, accessToken, refreshToken, email, password }`.

---

## Conventions & Notes

* **Sequential Integration Execution:** `test:integration` uses `--no-file-parallelism` because integration test files share a single test database and run `cleanDatabase()` between tests.
* **Rate Limiting:** `src/app.ts` applies an API rate limiter (`100` requests per 15 minutes) to `/api`. Avoid running the integration suite in tight loops.
* **Test Independence:** Every unit test resets mocks in `beforeEach(() => vi.clearAllMocks())`, and every integration test starts with a clean database.
