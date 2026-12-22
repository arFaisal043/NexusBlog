import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import { authService } from "../../src/modules/auth/auth.service";
import { prisma } from "../../src/lib/prisma";
import { createToken, verifyToken } from "../../src/utils/jwt";
import { CustomError } from "../../src/utils/customError";

vi.mock("../../src/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
  },
}));

vi.mock("bcryptjs", () => ({
  default: {
    compare: vi.fn(),
  },
}));

vi.mock("../../src/utils/jwt", () => ({
  createToken: vi.fn(),
  verifyToken: vi.fn(),
}));

vi.mock("../../src/config", () => ({
  config: {
    secret: "test-access-secret",
    expiresIn: "1h",
    refreshSecret: "test-refresh-secret",
    refreshExpiresIn: "7d",
  },
}));

describe("authService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // === Login User ===
  describe("loginUserService", () => {
    it("should login successfully and return accessToken, refreshToken, and user", async () => {
      // Arrange
      const credentials = {
        email: "user@example.com",
        password: "Password123!",
      };
      const mockUser = {
        id: "user-1",
        name: "Test User",
        email: "user@example.com",
        password: "hashed-password",
        role: "USER",
        activeStatus: "ACTIVE",
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-02"),
      };
      vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser as any);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      vi.mocked(createToken)
        .mockReturnValueOnce("mock-access-token")
        .mockReturnValueOnce("mock-refresh-token");

      // Act
      const result = await authService.loginUserService(credentials);

      // Assert
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: credentials.email },
      });
      expect(bcrypt.compare).toHaveBeenCalledWith(
        credentials.password,
        mockUser.password,
      );
      expect(result).toEqual({
        accessToken: "mock-access-token",
        refreshToken: "mock-refresh-token",
        user: {
          id: mockUser.id,
          name: mockUser.name,
          email: mockUser.email,
          role: mockUser.role,
          created_at: mockUser.createdAt,
          updated_at: mockUser.updatedAt,
        },
      });
    });

    it("should throw CustomError when email or password is missing", async () => {
      // Arrange
      const credentials = { email: "", password: "" };

      // Act & Assert
      await expect(authService.loginUserService(credentials)).rejects.toThrow(
        CustomError,
      );
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });

    it("should throw CustomError when user is not found", async () => {
      // Arrange
      const credentials = {
        email: "missing@example.com",
        password: "Password123!",
      };
      vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

      // Act & Assert
      await expect(authService.loginUserService(credentials)).rejects.toThrow(
        CustomError,
      );
    });

    it("should throw an Error when user account is INACTIVE", async () => {
      // Arrange
      const credentials = {
        email: "blocked@example.com",
        password: "Password123!",
      };
      vi.mocked(prisma.user.findUnique).mockResolvedValue({
        id: "user-2",
        activeStatus: "INACTIVE",
      } as any);

      // Act & Assert
      await expect(authService.loginUserService(credentials)).rejects.toThrow(
        "Your account has been blocked. Please contact with our support team.",
      );
    });

    it("should throw CustomError when password does not match", async () => {
      // Arrange
      const credentials = {
        email: "user@example.com",
        password: "WrongPassword",
      };
      vi.mocked(prisma.user.findUnique).mockResolvedValue({
        id: "user-1",
        password: "hashed-password",
        activeStatus: "ACTIVE",
      } as any);
      vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

      // Act & Assert
      await expect(authService.loginUserService(credentials)).rejects.toThrow(
        "Incorrect Password",
      );
    });
  });

  // === Refresh Access Token ===
  describe("refreshTokenService", () => {
    it("should return a new accessToken for a valid refresh token and active user", async () => {
      // Arrange
      const refreshToken = "valid-refresh-token";
      const mockUser = {
        id: "user-1",
        name: "Test User",
        email: "user@example.com",
        role: "USER",
        activeStatus: "ACTIVE",
      };
      vi.mocked(verifyToken).mockReturnValue({
        success: true,
        data: { id: "user-1" },
      } as any);
      vi.mocked(prisma.user.findUniqueOrThrow).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(createToken).mockReturnValue("new-access-token");

      // Act
      const result = await authService.refreshTokenService(refreshToken);

      // Assert
      expect(verifyToken).toHaveBeenCalledWith(
        refreshToken,
        "test-refresh-secret",
      );
      expect(prisma.user.findUniqueOrThrow).toHaveBeenCalledWith({
        where: { id: "user-1" },
      });
      expect(result).toEqual({ accessToken: "new-access-token" });
    });

    it("should throw an Error when refreshToken is missing", async () => {
      // Arrange & Act & Assert
      await expect(authService.refreshTokenService("")).rejects.toThrow(
        "Refresh token is required",
      );
    });

    it("should throw an Error when refreshToken verification fails", async () => {
      // Arrange
      vi.mocked(verifyToken).mockReturnValue({ success: false } as any);

      // Act & Assert
      await expect(
        authService.refreshTokenService("bad-token"),
      ).rejects.toThrow("Refresh token is not verified...");
    });

    it("should throw an Error when user is INACTIVE", async () => {
      // Arrange
      vi.mocked(verifyToken).mockReturnValue({
        success: true,
        data: { id: "user-1" },
      } as any);
      vi.mocked(prisma.user.findUniqueOrThrow).mockResolvedValue({
        id: "user-1",
        activeStatus: "INACTIVE",
      } as any);

      // Act & Assert
      await expect(
        authService.refreshTokenService("valid-token"),
      ).rejects.toThrow(
        "Your account has been blocked. Please contact with our support team.",
      );
    });
  });
});
