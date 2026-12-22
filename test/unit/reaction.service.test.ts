import { beforeEach, describe, expect, it, vi } from "vitest";
import { reactionService } from "../../src/modules/reaction/reaction.service";
import { prisma } from "../../src/lib/prisma";
import { ReactionType } from "../../generated/prisma/enums";

vi.mock("../../src/lib/prisma", () => ({
  prisma: {
    post: {
      findUniqueOrThrow: vi.fn(),
    },
    subscription: {
      findUnique: vi.fn(),
    },
    reaction: {
      findUnique: vi.fn(),
      delete: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
  },
}));

describe("reactionService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // === Toggle Reaction ===
  describe("toggleReaction", () => {
    it("should add a new reaction when none exists", async () => {
      // Arrange
      vi.mocked(prisma.post.findUniqueOrThrow).mockResolvedValue({
        id: "post-1",
        isPremium: false,
      } as any);
      vi.mocked(prisma.reaction.findUnique).mockResolvedValue(null);
      const created = { id: "r-1", type: ReactionType.LIKE };
      vi.mocked(prisma.reaction.create).mockResolvedValue(created as any);

      // Act
      const result = await reactionService.toggleReaction(
        "post-1",
        "user-1",
        ReactionType.LIKE,
      );

      // Assert
      expect(result).toEqual({
        message: "Reaction added",
        action: "added",
        data: created,
      });
    });

    it("should remove reaction when toggling the same type", async () => {
      // Arrange
      vi.mocked(prisma.post.findUniqueOrThrow).mockResolvedValue({
        id: "post-1",
        isPremium: false,
      } as any);
      vi.mocked(prisma.reaction.findUnique).mockResolvedValue({
        id: "r-1",
        type: ReactionType.LIKE,
      } as any);
      vi.mocked(prisma.reaction.delete).mockResolvedValue({} as any);

      // Act
      const result = await reactionService.toggleReaction(
        "post-1",
        "user-1",
        ReactionType.LIKE,
      );

      // Assert
      expect(prisma.reaction.delete).toHaveBeenCalledWith({
        where: { id: "r-1" },
      });
      expect(result).toEqual({ message: "Reaction removed", action: "removed" });
    });

    it("should update reaction when toggling a different type", async () => {
      // Arrange
      vi.mocked(prisma.post.findUniqueOrThrow).mockResolvedValue({
        id: "post-1",
        isPremium: false,
      } as any);
      vi.mocked(prisma.reaction.findUnique).mockResolvedValue({
        id: "r-1",
        type: ReactionType.LIKE,
      } as any);
      const updated = { id: "r-1", type: ReactionType.DISLIKE };
      vi.mocked(prisma.reaction.update).mockResolvedValue(updated as any);

      // Act
      const result = await reactionService.toggleReaction(
        "post-1",
        "user-1",
        ReactionType.DISLIKE,
      );

      // Assert
      expect(prisma.reaction.update).toHaveBeenCalledWith({
        where: { id: "r-1" },
        data: { type: ReactionType.DISLIKE },
      });
      expect(result).toEqual({
        message: "Reaction updated",
        action: "updated",
        data: updated,
      });
    });

    it("should throw an Error when non-premium user reacts to a premium post", async () => {
      // Arrange
      vi.mocked(prisma.post.findUniqueOrThrow).mockResolvedValue({
        id: "post-1",
        isPremium: true,
      } as any);
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue(null);

      // Act & Assert
      await expect(
        reactionService.toggleReaction("post-1", "user-1", ReactionType.LIKE),
      ).rejects.toThrow("Only active premium users can react to premium posts.");
    });
  });
});
