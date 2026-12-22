import { Router } from "express";
import { authController } from "./auth.controller";
import { validateRequest } from "../../middleware/validateRequest";
import { loginSchema } from "./auth.validation";

const router = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 example: Password123!
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
router.post("/login", validateRequest(loginSchema), authController.loginUser);
/**
 * @openapi
 * /api/auth/refresh-token:
 *   post:
 *     summary: Refresh access token using refreshToken cookie
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: New access token issued
 *       500:
 *         description: Missing or invalid refresh token
 */
router.post("/refresh-token", authController.refreshToken);

export const authRoutes = router;