import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import { userService } from "../../src/modules/user/user.service";
import { prisma } from "../../src/lib/prisma";
import { CustomError } from "../../src/utils/customError";

vi.mock("../../src/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      findFirstOrThrow: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn(),
  },
}));

vi.mock("../../src/config", () => ({
  config: {
    bcrypt_salt_rounds: "10",
  },
}));

describe("userService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // === Register User ===
  describe("registerUserService", () => {
    it("should hash password, create user with profile, and return user without password", async () => {
      // Arrange
      const payload = {
        name: "Jane Doe",
        email: "jane@example.com",
        password: "Password123!",
        profilePhoto: "https://example.com/photo.png",
        role: "USER" as any,
      };
      const createdUser = { id: "user-1", email: payload.email };
      const returnedUser = {
        id: "user-1",
        name: payload.name,
        email: payload.email,
        role: payload.role,
        profile: { profilePhoto: payload.profilePhoto },
      };

      vi.mocked(prisma.user.findUnique)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(returnedUser as any);
      vi.mocked(bcrypt.hash).mockResolvedValue("hashed-pass" as never);
      vi.mocked(prisma.user.create).mockResolvedValue(createdUser as any);

      // Act
      const result = await userService.registerUserService(payload);

      // Assert
      expect(bcrypt.hash).toHaveBeenCalledWith(payload.password, 10);
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          name: payload.name,
          email: payload.email,
          password: "hashed-pass",
          role: payload.role,
          profile: {
            create: {
              profilePhoto: payload.profilePhoto,
            },
          },
        },
      });
      expect(result).toEqual(returnedUser);
    });

    it("should throw CustomError when user already exists", async () => {
      // Arrange
      const payload = {
        name: "Jane Doe",
        email: "existing@example.com",
        password: "Password123!",
      } as any;
      vi.mocked(prisma.user.findUnique).mockResolvedValue({
        id: "user-1",
      } as any);

      // Act & Assert
      await expect(userService.registerUserService(payload)).rejects.toThrow(
        CustomError,
      );
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  // === Get My Profile ===
  describe("getMyProfileFromDB", () => {
    it("should return user profile without password", async () => {
      // Arrange
      const mockUser = {
        id: "user-1",
        name: "Jane Doe",
        profile: { bio: "Developer" },
      };
      vi.mocked(prisma.user.findFirstOrThrow).mockResolvedValue(
        mockUser as any,
      );

      // Act
      const result = await userService.getMyProfileFromDB("user-1");

      // Assert
      expect(prisma.user.findFirstOrThrow).toHaveBeenCalledWith({
        where: { id: "user-1" },
        omit: { password: true },
        include: { profile: true },
      });
      expect(result).toEqual(mockUser);
    });

    it("should throw when user is not found", async () => {
      // Arrange
      vi.mocked(prisma.user.findFirstOrThrow).mockRejectedValue(
        new Error("No User found"),
      );

      // Act & Assert
      await expect(
        userService.getMyProfileFromDB("missing-id"),
      ).rejects.toThrow("No User found");
    });
  });

  // === Update My Profile ===
  describe("updateMyProfileIntoDB", () => {
    it("should update user and nested profile fields", async () => {
      // Arrange
      const payload = {
        name: "Updated Name",
        profilePhoto: "new.png",
        bio: "New bio",
        role: "AUTHOR",
      };
      const updated = { id: "user-1", ...payload };
      vi.mocked(prisma.user.update).mockResolvedValue(updated as any);

      // Act
      const result = await userService.updateMyProfileIntoDB("user-1", payload);

      // Assert
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: "user-1" },
        data: {
          name: payload.name,
          role: payload.role,
          profile: {
            update: {
              profilePhoto: payload.profilePhoto,
              bio: payload.bio,
            },
          },
        },
        omit: { password: true },
        include: { profile: true },
      });
      expect(result).toEqual(updated);
    });
  });

  // === Delete User ===
  describe("deleteUserFromDB", () => {
    it("should delete user by id", async () => {
      // Arrange
      const deleted = { id: "user-1" };
      vi.mocked(prisma.user.delete).mockResolvedValue(deleted as any);

      // Act
      const result = await userService.deleteUserFromDB("user-1");

      // Assert
      expect(prisma.user.delete).toHaveBeenCalledWith({
        where: { id: "user-1" },
      });
      expect(result).toEqual(deleted);
    });
  });
});
