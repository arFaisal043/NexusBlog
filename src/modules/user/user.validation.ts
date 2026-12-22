import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 3 characters").max(50, "Name can be maximum 50 characters"),
	email: z
  		.string()
  		.trim()
  		.toLowerCase()
  		.email("Invalid email format"),
	password: z
		  .string()
		  .min(8, "Password must be at least 8 characters long")
		  .max(64, "Password must not exceed 64 characters")
		  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
		  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
		  .regex(/[0-9]/, "Password must contain at least one number")
		  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character")
		  .refine((val) => !/\s/.test(val), "Password cannot contain spaces"),
  profilePhoto: z.string().url("Profile photo must be a valid URL").optional(),
  role:         z.enum(["USER", "AUTHOR", "ADMIN"]).optional(),
});

export const updateProfileSchema = z.object({
  name:         z.string().min(2).optional(),
  profilePhoto: z.string().url().optional(),
  bio:          z.string().max(300, "Bio cannot exceed 300 characters").optional(),
});