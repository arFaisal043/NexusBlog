import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { commentController } from "./comment.controller";
import { Role } from "../../../generated/prisma/enums";
import { validateRequest } from "../../middleware/validateRequest";
import { createCommentSchema, updateCommentSchema } from "./comment.validation";

const router = Router();

/**
 * @openapi
 * /api/comments:
 *   post:
 *     summary: Create a comment on a post
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [postId, content]
 *             properties:
 *               postId:
 *                 type: string
 *               content:
 *                 type: string
 *     responses:
 *       201:
 *         description: Comment created
 */
router.post("/", authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR), validateRequest(createCommentSchema), commentController.createComment);
router.get("/author/:authorId", commentController.getCommentByAuthorId);
router.get("/:commentId", commentController.getCommentByCommentId);
/**
 * @openapi
 * /api/comments/{commentId}:
 *   patch:
 *     summary: Update a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Comment updated
 *       404:
 *         description: Comment not found
 */
router.patch("/:commentId", authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR), validateRequest(updateCommentSchema), commentController.updateComment);
router.delete("/:commentId",authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR), commentController.deleteComment);
router.patch("/:commentId/moderate", authMiddleware(Role.ADMIN), commentController.moderateComment);

export const commentsRoutes = router;