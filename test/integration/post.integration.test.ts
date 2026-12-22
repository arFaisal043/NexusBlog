import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import { cleanDatabase, createTestUserAndLogin } from "./setup";

describe("Post API Integration Tests", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  // === POST /api/posts ===
  describe("POST /api/posts", () => {
    it("should create a post when authenticated", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .post("/api/posts")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          title: "Integration Test Post",
          content: "Some content here",
          tags: ["test"],
          isPremium: false,
        });

      // Assert
      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe("Integration Test Post");
    });

    it("should return 400 when required fields are missing", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .post("/api/posts")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({});

      // Assert
      expect(res.status).toBe(400);
    });

    it("should return 401 when unauthenticated", async () => {
      // Act
      const res = await request(app)
        .post("/api/posts")
        .send({ title: "Test", content: "Body" });

      // Assert
      expect(res.status).toBe(401);
    });
  });

  // === GET /api/posts & GET /api/posts/:postId ===
  describe("GET /api/posts & GET /api/posts/:postId", () => {
    it("should list public posts", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();
      await request(app)
        .post("/api/posts")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ title: "Public Post", content: "Public post content", tags: ["test"], isPremium: false });

      // Act
      const res = await request(app).get("/api/posts");

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.data.data.length).toBeGreaterThanOrEqual(1);
    });

    it("should return 500 when postId does not exist", async () => {
      // Act
      const res = await request(app).get(
        "/api/posts/00000000-0000-0000-0000-000000000000",
      );

      // Assert
      expect(res.status).toBe(500);
    });
  });
});
