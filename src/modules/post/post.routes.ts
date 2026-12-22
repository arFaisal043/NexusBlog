import { Router } from "express";
import { postController } from "./post.controller";
import { authMiddleware, optionalAuthMiddleware } from "../../middleware/auth.middleware";
import { Role } from "../../../generated/prisma/enums";
import { validateRequest } from "../../middleware/validateRequest";
import { createPostSchema, updatePostSchema } from "./post.validation";

const router = Router();

/**
 * @openapi
 * /api/posts:
 *   post:
 *     summary: Create a new post
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, content, tags]
 *             properties:
 *               title:
 *                 type: string
 *               content:
 *                 type: string
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               isPremium:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Post created
 *       400:
 *         description: Validation error
 */
router.post("/", authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR), validateRequest(createPostSchema), postController.createPost);

/**
 * @openapi
 * /api/posts:
 *   get:
 *     summary: Get all public posts
 *     tags: [Posts]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: tag
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of posts
 */
router.get("/", postController.getAllPosts);

// router.get("/search", postController.searchPosts); // for practicing

router.get("/my-post", authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR), postController.getMyPosts);

router.get("/stats", authMiddleware(Role.ADMIN), postController.getPostStats);

router.get("/popular", postController.getPopularPosts);

/**
 * @openapi
 * /api/posts/{postId}:
 *   get:
 *     summary: Get a single post by ID
 *     tags: [Posts]
 *     parameters:
 *       - in: path
 *         name: postId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Post details
 */
router.get("/:postId", optionalAuthMiddleware, postController.getPostsById);

router.patch("/:postId", authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR), validateRequest(updatePostSchema), postController.updatePost);

router.delete("/:postId", authMiddleware(Role.ADMIN, Role.USER, Role.AUTHOR), postController.deletePost);


export const postRoutes = router;