import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import { cleanDatabase, createTestUserAndLogin } from "./setup";

describe("Auth API Integration Tests", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  // === POST /api/auth/login ===
  describe("POST /api/auth/login", () => {
    it("should login successfully with valid credentials", async () => {
      // Arrange
      const { email, password } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email, password });

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("accessToken");
    });

    it("should return 400 when required fields are missing", async () => {
      // Act
      const res = await request(app).post("/api/auth/login").send({});

      // Assert
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should return 401 when password is incorrect", async () => {
      // Arrange
      const { email } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email, password: "WrongPassword!" });

      // Assert
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("should return 401 when user does not exist", async () => {
      // Act
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "nonexistent@example.com", password: "Password123!" });

      // Assert
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  // === POST /api/auth/refresh-token ===
  describe("POST /api/auth/refresh-token", () => {
    it("should return a new accessToken when valid refreshToken cookie is provided", async () => {
      // Arrange
      const { refreshToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .post("/api/auth/refresh-token")
        .set("Cookie", [`refreshToken=${refreshToken}`]);

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(typeof res.body.data).toBe("string");
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it("should return 500 when refreshToken cookie is missing", async () => {
      // Act
      const res = await request(app).post("/api/auth/refresh-token");

      // Assert
      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });
  });
});
