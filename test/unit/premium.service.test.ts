import { beforeEach, describe, expect, it, vi } from "vitest";
import { premiumContentService } from "../../src/modules/premium/premium.service";
import { prisma } from "../../src/lib/prisma";

vi.mock("../../src/lib/prisma", () => ({
  prisma: {
    post: {
      findMany: vi.fn(),
    },
  },
}));

describe("premiumContentService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // === Get Premium Content ===
  describe("GetPremiumContent", () => {
    it("should return all posts where isPremium is true", async () => {
      // Arrange
      const premiumPosts = [{ id: "post-1", title: "VIP", isPremium: true }];
      vi.mocked(prisma.post.findMany).mockResolvedValue(premiumPosts as any);

      // Act
      const result = await premiumContentService.GetPremiumContent();

      // Assert
      expect(prisma.post.findMany).toHaveBeenCalledWith({
        where: { isPremium: true },
      });
      expect(result).toEqual(premiumPosts);
    });

    it("should propagate database errors", async () => {
      // Arrange
      vi.mocked(prisma.post.findMany).mockRejectedValue(
        new Error("DB connection failed"),
      );

      // Act & Assert
      await expect(premiumContentService.GetPremiumContent()).rejects.toThrow(
        "DB connection failed",
      );
    });
  });
});
