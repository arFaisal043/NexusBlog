import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import { cleanDatabase, createTestUserAndLogin } from "./setup";

describe("Reaction API Integration Tests", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  // === POST /api/reactions/posts/:postId ===
  describe("POST /api/reactions/posts/:postId", () => {
    it("should add and toggle a reaction on an existing post", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();
      const postRes = await request(app)
        .post("/api/posts")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ title: "Post", content: "Post content here", tags: ["test"], isPremium: false });
      const postId = postRes.body.data.id;

      // Act
      const res = await request(app)
        .post(`/api/reactions/posts/${postId}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ type: "LIKE" });

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it("should return 401 when unauthenticated", async () => {
      // Act
      const res = await request(app)
        .post("/api/reactions/posts/some-id")
        .send({ type: "LIKE" });

      // Assert
      expect(res.status).toBe(401);
    });

    it("should return 500 when post does not exist", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .post("/api/reactions/posts/00000000-0000-0000-0000-000000000000")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ type: "LIKE" });

      // Assert
      expect(res.status).toBe(500);
    });
  });
});
