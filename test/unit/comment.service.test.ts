import { beforeEach, describe, expect, it, vi } from "vitest";
import { commentServices } from "../../src/modules/comment/comment.service";
import { prisma } from "../../src/lib/prisma";
import { CustomError } from "../../src/utils/customError";
import { Role } from "../../generated/prisma/enums";

vi.mock("../../src/lib/prisma", () => ({
  prisma: {
    post: {
      findUniqueOrThrow: vi.fn(),
    },
    subscription: {
      findUnique: vi.fn(),
    },
    comment: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

describe("commentServices", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // === Create Comment ===
  describe("createComment", () => {
    it("should create a comment on a non-premium post", async () => {
      // Arrange
      const payload = { postId: "post-1", content: "Great post!" };
      const created = { id: "c-1", ...payload, authorId: "user-1" };
      vi.mocked(prisma.post.findUniqueOrThrow).mockResolvedValue({
        id: "post-1",
        isPremium: false,
      } as any);
      vi.mocked(prisma.comment.create).mockResolvedValue(created as any);

      // Act
      const result = await commentServices.createComment(payload, "user-1");

      // Assert
      expect(result).toEqual(created);
    });

    it("should throw an Error when non-premium user comments on a premium post", async () => {
      // Arrange
      const payload = { postId: "post-1", content: "Great post!" };
      vi.mocked(prisma.post.findUniqueOrThrow).mockResolvedValue({
        id: "post-1",
        isPremium: true,
      } as any);
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue(null);

      // Act & Assert
      await expect(
        commentServices.createComment(payload, "user-1"),
      ).rejects.toThrow(
        "Only active premium users can comment on premium posts.",
      );
    });
  });

  // === Update Comment ===
  describe("updateComment", () => {
    it("should update comment when user is the author", async () => {
      // Arrange
      vi.mocked(prisma.comment.findUnique).mockResolvedValue({
        id: "c-1",
        authorId: "user-1",
      } as any);
      vi.mocked(prisma.comment.update).mockResolvedValue({
        id: "c-1",
        content: "Updated",
      } as any);

      // Act
      const result = await commentServices.updateComment(
        { content: "Updated" },
        "c-1",
        "user-1",
        Role.USER,
      );

      // Assert
      expect(result).toEqual({ id: "c-1", content: "Updated" });
    });

    it("should throw CustomError when comment is not found", async () => {
      // Arrange
      vi.mocked(prisma.comment.findUnique).mockResolvedValue(null);

      // Act & Assert
      await expect(
        commentServices.updateComment(
          { content: "Updated" },
          "c-missing",
          "user-1",
          Role.USER,
        ),
      ).rejects.toThrow(CustomError);
    });

    it("should throw CustomError when user is neither author nor ADMIN", async () => {
      // Arrange
      vi.mocked(prisma.comment.findUnique).mockResolvedValue({
        id: "c-1",
        authorId: "other-user",
      } as any);

      // Act & Assert
      await expect(
        commentServices.updateComment(
          { content: "Updated" },
          "c-1",
          "user-1",
          Role.USER,
        ),
      ).rejects.toThrow("You do not have permission to update this comment");
    });
  });

  // === Delete Comment ===
  describe("deleteComment", () => {
    it("should delete comment when user is ADMIN", async () => {
      // Arrange
      vi.mocked(prisma.comment.findUnique).mockResolvedValue({
        id: "c-1",
        authorId: "other-user",
      } as any);
      vi.mocked(prisma.comment.delete).mockResolvedValue({ id: "c-1" } as any);

      // Act
      const result = await commentServices.deleteComment(
        "c-1",
        "admin-1",
        Role.ADMIN,
      );

      // Assert
      expect(result).toEqual({ id: "c-1" });
    });

    it("should throw CustomError when comment does not exist", async () => {
      // Arrange
      vi.mocked(prisma.comment.findUnique).mockResolvedValue(null);

      // Act & Assert
      await expect(
        commentServices.deleteComment("c-missing", "user-1", Role.USER),
      ).rejects.toThrow("Comment is not exist");
    });
  });
});
