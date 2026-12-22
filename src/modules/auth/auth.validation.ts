import { z } from "zod";

export const loginSchema = z.object({
  email: z
  	.string()
  	.trim()
  	.toLowerCase()
  	.email("Invalid email format"),
	password: 
		z.string()
		.min(8, "Password must be at least 8 characters long")
		.max(64, "Password must not exceed 64 characters")
		.regex(/[A-Z]/, "Password must contain at least one uppercase letter")
		.regex(/[a-z]/, "Password must contain at least one lowercase letter")
		.regex(/[0-9]/, "Password must contain at least one number")
		.regex(/[^A-Za-z0-9]/, "Password must contain at least one special character")
		.refine((val) => !/\s/.test(val), "Password cannot contain spaces")
});