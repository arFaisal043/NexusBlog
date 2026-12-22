import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import { cleanDatabase, createTestUserAndLogin } from "./setup";

describe("Bookmark API Integration Tests", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  // === POST /api/bookmarks/posts/:postId ===
  describe("POST /api/bookmarks/posts/:postId", () => {
    it("should toggle bookmark on and off for an existing post", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();
      const postRes = await request(app)
        .post("/api/posts")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ title: "Post", content: "Post content here", tags: ["test"], isPremium: false });
      const postId = postRes.body.data.id;

      // Act (add)
      const addRes = await request(app)
        .post(`/api/bookmarks/posts/${postId}`)
        .set("Authorization", `Bearer ${accessToken}`);

      // Assert (add)
      expect(addRes.status).toBe(200);
      expect(addRes.body.data.action).toBe("added");

      // Act (remove)
      const removeRes = await request(app)
        .post(`/api/bookmarks/posts/${postId}`)
        .set("Authorization", `Bearer ${accessToken}`);

      // Assert (remove)
      expect(removeRes.status).toBe(200);
      expect(removeRes.body.data.action).toBe("removed");
    });

    it("should return 401 when unauthenticated", async () => {
      // Act
      const res = await request(app).post("/api/bookmarks/posts/some-id");

      // Assert
      expect(res.status).toBe(401);
    });
  });

  // === GET /api/bookmarks ===
  describe("GET /api/bookmarks", () => {
    it("should return user bookmarks", async () => {
      // Arrange
      const { accessToken } = await createTestUserAndLogin();

      // Act
      const res = await request(app)
        .get("/api/bookmarks")
        .set("Authorization", `Bearer ${accessToken}`);

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty("data");
      expect(res.body.data).toHaveProperty("meta");
    });
  });
});
