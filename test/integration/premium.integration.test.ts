import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import { cleanDatabase, createTestUserAndLogin } from "./setup";

describe("Premium API Integration Tests", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  // === GET /api/premium ===
  describe("GET /api/premium", () => {
    it("should return 401 when unauthenticated", async () => {
      // Act
      const res = await request(app).get("/api/premium");

      // Assert
      expect(res.status).toBe(401);
    });

    it("should deny access when user has no active subscription", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .get("/api/premium")
        .set("Authorization", `Bearer ${accessToken}`);

      // Assert
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it("should return premium posts when user has an ACTIVE subscription", async () => {
      // Arrange
      const { user, accessToken } = await createTestUserAndLogin();
      await prisma.subscription.create({
        data: {
          userId: user.id,
          stripeCustomerId: "cus_prem_1",
          stripeSubscriptionId: "sub_prem_1",
          status: "ACTIVE",
          currentPeriodEnd: new Date(Date.now() + 86400000),
        },
      });

      // Act
      const res = await request(app)
        .get("/api/premium")
        .set("Authorization", `Bearer ${accessToken}`);

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
