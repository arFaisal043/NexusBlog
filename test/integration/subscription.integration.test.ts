import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import app from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import { stripe } from "../../src/lib/stripe";
import { cleanDatabase, createTestUserAndLogin } from "./setup";

vi.mock("../../src/lib/stripe", () => ({
  stripe: {
    customers: {
      create: vi.fn().mockResolvedValue({ id: "cus_test_int_1" }),
    },
    checkout: {
      sessions: {
        create: vi
          .fn()
          .mockResolvedValue({ url: "https://checkout.stripe.com/test" }),
      },
    },
    subscriptions: {
      retrieve: vi.fn().mockResolvedValue({
        id: "sub_test_int_1",
        current_period_end: Math.floor(Date.now() / 1000) + 86400,
      }),
      cancel: vi.fn().mockResolvedValue({
        id: "sub_test_int_1",
        status: "canceled",
      }),
    },
    webhooks: {
      constructEvent: vi.fn(),
    },
  },
}));

describe("Subscription API Integration Tests", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  // === POST /api/subscription/create-checkout-session ===
  describe("POST /api/subscription/create-checkout-session", () => {
    it("should create a checkout session for an authenticated user", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .post("/api/subscription/create-checkout-session")
        .set("Authorization", `Bearer ${accessToken}`);

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty("paymentUrl");
    });

    it("should return 401 when unauthenticated", async () => {
      // Act
      const res = await request(app).post(
        "/api/subscription/create-checkout-session",
      );

      // Assert
      expect(res.status).toBe(401);
    });
  });

  // === GET /api/subscription/subscription-status ===
  describe("GET /api/subscription/subscription-status", () => {
    it("should return 500 when user has no subscription record", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .get("/api/subscription/subscription-status")
        .set("Authorization", `Bearer ${accessToken}`);

      // Assert
      expect(res.status).toBe(500);
    });
  });

  // === POST /api/subscription/webhook ===
  describe("POST /api/subscription/webhook", () => {
    it("should return 500 when webhook signature verification fails", async () => {
      // Arrange
      vi.mocked(stripe.webhooks.constructEvent).mockImplementation(() => {
        throw new Error("Invalid signature");
      });

      // Act
      const res = await request(app)
        .post("/api/subscription/webhook")
        .set("stripe-signature", "bad_sig")
        .set("Content-Type", "application/json")
        .send(Buffer.from(JSON.stringify({ type: "test" })));

      // Assert
      expect(res.status).toBe(500);
    });
  });
});
