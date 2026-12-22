import { beforeEach, describe, expect, it, vi } from "vitest";
import { postService } from "../../src/modules/post/post.service";
import { prisma } from "../../src/lib/prisma";

vi.mock("../../src/lib/prisma", () => ({
  prisma: {
    subscription: {
      findUnique: vi.fn(),
    },
    post: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
}));

describe("postService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // === Create Post ===
  describe("createPost", () => {
    it("should create a non-premium post without checking subscription", async () => {
      // Arrange
      const payload = {
        title: "Hello World",
        content: "Post content",
        isPremium: false,
      } as any;
      const created = { id: "post-1", ...payload, authorId: "user-1" };
      vi.mocked(prisma.post.create).mockResolvedValue(created as any);

      // Act
      const result = await postService.createPost(payload, "user-1");

      // Assert
      expect(prisma.subscription.findUnique).not.toHaveBeenCalled();
      expect(prisma.post.create).toHaveBeenCalledWith({
        data: { ...payload, authorId: "user-1" },
      });
      expect(result).toEqual(created);
    });

    it("should create a premium post when user has an ACTIVE subscription", async () => {
      // Arrange
      const payload = {
        title: "Premium Post",
        content: "Exclusive",
        isPremium: true,
      } as any;
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        status: "ACTIVE",
      } as any);
      vi.mocked(prisma.post.create).mockResolvedValue({
        id: "post-2",
        ...payload,
      } as any);

      // Act
      const result = await postService.createPost(payload, "user-1");

      // Assert
      expect(result).toEqual({ id: "post-2", ...payload });
    });

    it("should throw an Error when non-premium user tries to create a premium post", async () => {
      // Arrange
      const payload = {
        title: "Premium Post",
        content: "Exclusive",
        isPremium: true,
      } as any;
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        status: "EXPIRED",
      } as any);

      // Act & Assert
      await expect(postService.createPost(payload, "user-1")).rejects.toThrow(
        "Only premium users can create premium content.",
      );
      expect(prisma.post.create).not.toHaveBeenCalled();
    });
  });

  // === Get All Posts ===
  describe("getAllPosts", () => {
    it("should return paginated non-premium posts", async () => {
      // Arrange
      const posts = [{ id: "post-1", title: "Hello" }];
      vi.mocked(prisma.post.findMany).mockResolvedValue(posts as any);
      vi.mocked(prisma.post.count).mockResolvedValue(1);

      // Act
      const result = await postService.getAllPosts({ page: 1, limit: 10 });

      // Assert
      expect(result.data).toEqual(posts);
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });
  });
});
