import { NextFunction, Request, Response, Router } from "express";
import { premiumContentController } from "./premium.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { Role, SubscriptionStatus } from "../../../generated/prisma/enums";
import { subscriptionGuard } from "../../middleware/premiumGuard";

const router = Router();

/**
 * @openapi
 * /api/premium:
 *   get:
 *     summary: Get premium content (requires active subscription)
 *     tags: [Premium]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Premium posts retrieved
 *       401:
 *         description: Unauthorized
 */
router.get(
  "/",
  authMiddleware(Role.ADMIN, Role.AUTHOR, Role.USER),
  subscriptionGuard(),
  premiumContentController.GetPremiumContent,
);

export const premiumContentRoutes = router;