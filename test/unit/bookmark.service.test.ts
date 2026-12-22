import { beforeEach, describe, expect, it, vi } from "vitest";
import { bookmarkService } from "../../src/modules/bookmark/bookmark.service";
import { prisma } from "../../src/lib/prisma";

vi.mock("../../src/lib/prisma", () => ({
  prisma: {
    post: {
      findUniqueOrThrow: vi.fn(),
    },
    subscription: {
      findUnique: vi.fn(),
    },
    bookmark: {
      findUnique: vi.fn(),
      delete: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
}));

describe("bookmarkService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // === Toggle Bookmark ===
  describe("toggleBookmark", () => {
    it("should add a bookmark when it does not exist on a non-premium post", async () => {
      // Arrange
      vi.mocked(prisma.post.findUniqueOrThrow).mockResolvedValue({
        id: "post-1",
        isPremium: false,
      } as any);
      vi.mocked(prisma.bookmark.findUnique).mockResolvedValue(null);
      const created = { id: "bm-1", postId: "post-1", userId: "user-1" };
      vi.mocked(prisma.bookmark.create).mockResolvedValue(created as any);

      // Act
      const result = await bookmarkService.toggleBookmark("post-1", "user-1");

      // Assert
      expect(prisma.bookmark.create).toHaveBeenCalledWith({
        data: { postId: "post-1", userId: "user-1" },
      });
      expect(result).toEqual({
        message: "Bookmark added",
        action: "added",
        data: created,
      });
    });

    it("should remove a bookmark when it already exists", async () => {
      // Arrange
      vi.mocked(prisma.post.findUniqueOrThrow).mockResolvedValue({
        id: "post-1",
        isPremium: false,
      } as any);
      vi.mocked(prisma.bookmark.findUnique).mockResolvedValue({
        id: "bm-1",
      } as any);
      vi.mocked(prisma.bookmark.delete).mockResolvedValue({} as any);

      // Act
      const result = await bookmarkService.toggleBookmark("post-1", "user-1");

      // Assert
      expect(prisma.bookmark.delete).toHaveBeenCalledWith({
        where: { id: "bm-1" },
      });
      expect(result).toEqual({ message: "Bookmark removed", action: "removed" });
    });

    it("should throw an Error when non-premium user bookmarks a premium post", async () => {
      // Arrange
      vi.mocked(prisma.post.findUniqueOrThrow).mockResolvedValue({
        id: "post-1",
        isPremium: true,
      } as any);
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        status: "CANCELED",
      } as any);

      // Act & Assert
      await expect(
        bookmarkService.toggleBookmark("post-1", "user-1"),
      ).rejects.toThrow("Only active premium users can bookmark premium posts.");
    });
  });

  // === Get My Bookmarks ===
  describe("getMyBookmarks", () => {
    it("should return paginated bookmarks and meta", async () => {
      // Arrange
      const bookmarks = [{ id: "bm-1", postId: "post-1" }];
      vi.mocked(prisma.bookmark.findMany).mockResolvedValue(bookmarks as any);
      vi.mocked(prisma.bookmark.count).mockResolvedValue(1);

      // Act
      const result = await bookmarkService.getMyBookmarks("user-1", {
        page: 1,
        limit: 10,
      });

      // Assert
      expect(result.data).toEqual(bookmarks);
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });
  });
});
