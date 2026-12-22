import request from "supertest";
import app from "../../src/app";
import { prisma } from "../../src/lib/prisma";

// Ensure integration tests use a separate test database if TEST_DATABASE_URL is provided
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

// === Clean Test Database ===
export const cleanDatabase = async () => {
  await prisma.reaction.deleteMany();
  await prisma.bookmark.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();
};

// === Create Test User & Auth Token ===
export const createTestUserAndLogin = async (overrides?: {
  name?: string;
  email?: string;
  password?: string;
  role?: "USER" | "ADMIN" | "AUTHOR";
}) => {
  const email =
    overrides?.email ||
    `test-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const password = overrides?.password || "Password123!";
  const name = overrides?.name || "Test User";
  const role = overrides?.role || "USER";

  const registerRes = await request(app).post("/api/users/register").send({
    name,
    email,
    password,
    role,
  });

  const loginRes = await request(app).post("/api/auth/login").send({
    email,
    password,
  });

  return {
    user: registerRes.body?.data,
    accessToken: loginRes.body?.data?.accessToken as string,
    refreshToken: loginRes.body?.data?.refreshToken as string,
    email,
    password,
  };
};
