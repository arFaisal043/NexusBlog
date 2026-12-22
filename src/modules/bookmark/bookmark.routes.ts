import { Router } from "express";
import { bookmarkController } from "./bookmark.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { Role } from "../../../generated/prisma/enums";

const router = Router();

// /api/bookmarks/posts/:postId
/**
 * @openapi
 * /api/bookmarks/posts/{postId}:
 *   post:
 *     summary: Toggle bookmark on a post
 *     tags: [Bookmarks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: postId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Bookmark toggled
 */
router.post("/posts/:postId", authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR),bookmarkController.toggleBookmark);

// /api/bookmarks
/**
 * @openapi
 * /api/bookmarks:
 *   get:
 *     summary: Get current user's bookmarks
 *     tags: [Bookmarks]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Paginated bookmarks
 */
router.get("/", authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR), bookmarkController.getMyBookmarks);

export const bookmarkRoutes = router;
