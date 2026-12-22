import { Router } from "express";
import { subscriptionController } from "./subscription.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { Role } from "../../../generated/prisma/enums";

const router = Router();

/**
 * @openapi
 * /api/subscription/create-checkout-session:
 *   post:
 *     summary: Create a Stripe checkout session
 *     tags: [Subscription]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Checkout session URL returned
 */
router.post(
  "/create-checkout-session",
  authMiddleware(Role.USER, Role.ADMIN, Role.AUTHOR),
  subscriptionController.createCheckoutSession,
);

// Cancel Subscription Router
/**
 * @openapi
 * /api/subscription/cancel:
 *   post:
 *     summary: Cancel active subscription
 *     tags: [Subscription]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Subscription canceled
 */
router.post(
  "/cancel",
  authMiddleware(Role.USER, Role.ADMIN, Role.AUTHOR),
  subscriptionController.cancelSubscription,
);

// webhook endpoint
router.post("/webhook", subscriptionController.handleWebhook);

// get subscription status
/**
 * @openapi
 * /api/subscription/subscription-status:
 *   get:
 *     summary: Get current user's subscription status
 *     tags: [Subscription]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Subscription status retrieved
 */
router.get(
  "/subscription-status",
  authMiddleware(Role.USER, Role.ADMIN, Role.AUTHOR),
  subscriptionController.getSubscriptionStatus,
);

export const subscriptionRoutes = router;