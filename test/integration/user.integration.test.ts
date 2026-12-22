import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import { cleanDatabase, createTestUserAndLogin } from "./setup";

describe("User API Integration Tests", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  // === POST /api/users/register ===
  describe("POST /api/users/register", () => {
    it("should register a new user successfully", async () => {
      // Act
      const res = await request(app).post("/api/users/register").send({
        name: "Alice",
        email: "alice@example.com",
        password: "Password123!",
      });

      // Assert
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe("alice@example.com");
      expect(res.body.data.password).toBeUndefined();
    });

    it("should return 400 when required fields are missing or invalid", async () => {
      // Act
      const res = await request(app).post("/api/users/register").send({
        email: "not-an-email",
      });

      // Assert
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should return 400 when registering a duplicate email", async () => {
      // Arrange
      await createTestUserAndLogin({ email: "dup@example.com" });

      // Act
      const res = await request(app).post("/api/users/register").send({
        name: "Duplicate",
        email: "dup@example.com",
        password: "Password123!",
      });

      // Assert
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // === GET /api/users/me ===
  describe("GET /api/users/me", () => {
    it("should return current user profile when authenticated", async () => {
      // Arrange
      const { accessToken, email } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .get("/api/users/me")
        .set("Authorization", `Bearer ${accessToken}`);

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe(email);
    });

    it("should return 401 when unauthenticated", async () => {
      // Act
      const res = await request(app).get("/api/users/me");

      // Assert
      expect(res.status).toBe(401);
    });
  });

  // === PUT /api/users/my-profile ===
  describe("PUT /api/users/my-profile", () => {
    it("should update user profile", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .put("/api/users/my-profile")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ name: "Updated Alice", bio: "Hello world" });

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("Updated Alice");
    });
  });

  // === DELETE /api/users/:id ===
  describe("DELETE /api/users/:id", () => {
    it("should allow ADMIN to delete a user", async () => {
      // Arrange
      const admin = await createTestUserAndLogin({ role: "ADMIN" });
      const target = await createTestUserAndLogin({ role: "USER" });

      // Act
      const res = await request(app)
        .delete(`/api/users/${target.user.id}`)
        .set("Authorization", `Bearer ${admin.accessToken}`);

      // Assert
      expect(res.status).toBe(200);
    });

    it("should forbid non-ADMIN user from deleting a user", async () => {
      // Arrange
      const user = await createTestUserAndLogin({ role: "USER" });

      // Act
      const res = await request(app)
        .delete(`/api/users/${user.user.id}`)
        .set("Authorization", `Bearer ${user.accessToken}`);

      // Assert
      expect(res.status).toBe(403);
    });
  });
});
