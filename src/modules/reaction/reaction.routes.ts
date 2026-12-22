import { Router } from "express";
import { reactionController } from "./reaction.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { Role } from "../../../generated/prisma/enums";

const router = Router();

// /api/reactions/posts/:postId
/**
 * @openapi
 * /api/reactions/posts/{postId}:
 *   post:
 *     summary: Toggle reaction on a post
 *     tags: [Reactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: postId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type]
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [LIKE, LOVE, HAHA, WOW, SAD, ANGRY]
 *     responses:
 *       200:
 *         description: Reaction toggled
 */
router.post(
  "/posts/:postId",
  authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR),
  reactionController.toggleReaction
);

export const reactionRoutes = router;
