import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import { cleanDatabase, createTestUserAndLogin } from "./setup";

describe("Comment API Integration Tests", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  // === POST /api/comments ===
  describe("POST /api/comments", () => {
    it("should create a comment on an existing post", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();
      const postRes = await request(app)
        .post("/api/posts")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ title: "Post", content: "Post content here", tags: ["test"], isPremium: false });
      const postId = postRes.body.data.id;

      // Act
      const res = await request(app)
        .post("/api/comments")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ postId, content: "Nice article!" });

      // Assert
      expect(res.status).toBe(201);
      expect(res.body.data.content).toBe("Nice article!");
    });

    it("should return 400 when content is missing", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .post("/api/comments")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ postId: "some-id" });

      // Assert
      expect(res.status).toBe(400);
    });

    it("should return 401 when unauthenticated", async () => {
      // Act
      const res = await request(app)
        .post("/api/comments")
        .send({ postId: "some-id", content: "Hi" });

      // Assert
      expect(res.status).toBe(401);
    });
  });

  // === PATCH & DELETE /api/comments/:commentId ===
  describe("PATCH & DELETE /api/comments/:commentId", () => {
    it("should return 404 when updating a non-existent comment", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .patch("/api/comments/00000000-0000-0000-0000-000000000000")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ content: "Updated" });

      // Assert
      expect(res.status).toBe(404);
    });
  });
});
