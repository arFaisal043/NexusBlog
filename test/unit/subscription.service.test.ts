import { beforeEach, describe, expect, it, vi } from "vitest";
import { subscriptionServices } from "../../src/modules/subscription/subscription.service";
import { prisma } from "../../src/lib/prisma";
import { stripe } from "../../src/lib/stripe";
import { SubscriptionStatus } from "../../generated/prisma/enums";

vi.mock("../../src/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    subscription: {
      findUniqueOrThrow: vi.fn(),
      findUnique: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("../../src/lib/stripe", () => ({
  stripe: {
    customers: {
      create: vi.fn(),
    },
    checkout: {
      sessions: {
        create: vi.fn(),
      },
    },
    subscriptions: {
      retrieve: vi.fn(),
      cancel: vi.fn(),
    },
    webhooks: {
      constructEvent: vi.fn(),
    },
  },
}));

vi.mock("../../src/config", () => ({
  config: {
    stripe_product_price_id: "price_test_123",
    stripe_webhook_secret: "whsec_test_123",
    app_url: "http://localhost:3000",
  },
}));

describe("subscriptionServices", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // === Create Checkout Session ===
  describe("createCheckoutSession", () => {
    it("should create a new Stripe customer and checkout session when user has no subscription", async () => {
      // Arrange
      const userId = "user-1";
      const mockTx = {
        user: {
          findFirstOrThrow: vi.fn().mockResolvedValue({
            id: userId,
            email: "user@example.com",
            name: "Test User",
            subscription: null,
          }),
        },
      };
      vi.mocked(prisma.$transaction).mockImplementation((cb: any) => cb(mockTx));
      vi.mocked(stripe.customers.create).mockResolvedValue({
        id: "cus_new_123",
      } as any);
      vi.mocked(stripe.checkout.sessions.create).mockResolvedValue({
        url: "https://checkout.stripe.com/pay/cs_test_123",
      } as any);

      // Act
      const result = await subscriptionServices.createCheckoutSession(userId);

      // Assert
      expect(mockTx.user.findFirstOrThrow).toHaveBeenCalledWith({
        where: { id: userId },
        include: { subscription: true },
      });
      expect(stripe.customers.create).toHaveBeenCalledWith({
        email: "user@example.com",
        name: "Test User",
        metadata: { userId },
      });
      expect(stripe.checkout.sessions.create).toHaveBeenCalledWith({
        line_items: [{ price: "price_test_123", quantity: 1 }],
        mode: "subscription",
        customer: "cus_new_123",
        payment_method_types: ["card"],
        success_url: "http://localhost:3000/premium?success=true",
        cancel_url: "http://localhost:3000/payment?success=false",
        metadata: { userId },
      });
      expect(result).toEqual({
        paymentUrl: "https://checkout.stripe.com/pay/cs_test_123",
      });
    });

    it("should reuse existing stripeCustomerId when user already has a subscription", async () => {
      // Arrange
      const userId = "user-1";
      const mockTx = {
        user: {
          findFirstOrThrow: vi.fn().mockResolvedValue({
            id: userId,
            email: "user@example.com",
            name: "Test User",
            subscription: { stripeCustomerId: "cus_existing_456" },
          }),
        },
      };
      vi.mocked(prisma.$transaction).mockImplementation((cb: any) => cb(mockTx));
      vi.mocked(stripe.checkout.sessions.create).mockResolvedValue({
        url: "https://checkout.stripe.com/pay/cs_test_456",
      } as any);

      // Act
      const result = await subscriptionServices.createCheckoutSession(userId);

      // Assert
      expect(stripe.customers.create).not.toHaveBeenCalled();
      expect(stripe.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({ customer: "cus_existing_456" }),
      );
      expect(result).toEqual({
        paymentUrl: "https://checkout.stripe.com/pay/cs_test_456",
      });
    });

    it("should throw an error when user is not found", async () => {
      // Arrange
      const userId = "missing-user";
      const mockTx = {
        user: {
          findFirstOrThrow: vi
            .fn()
            .mockRejectedValue(new Error("No User found")),
        },
      };
      vi.mocked(prisma.$transaction).mockImplementation((cb: any) => cb(mockTx));

      // Act & Assert
      await expect(
        subscriptionServices.createCheckoutSession(userId),
      ).rejects.toThrow("No User found");
      expect(stripe.customers.create).not.toHaveBeenCalled();
      expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
    });
  });

  // === Handle Stripe Webhook ===
  describe("handleWebhook", () => {
    it("should handle checkout.session.completed and upsert an ACTIVE subscription", async () => {
      // Arrange
      const payload = Buffer.from("raw-payload");
      const signature = "valid-sig";
      const periodEndSeconds = 1800000000;

      vi.mocked(stripe.webhooks.constructEvent).mockReturnValue({
        type: "checkout.session.completed",
        data: {
          object: {
            metadata: { userId: "user-1" },
            customer: "cus_123",
            subscription: "sub_123",
          },
        },
      } as any);
      vi.mocked(stripe.subscriptions.retrieve).mockResolvedValue({
        id: "sub_123",
        current_period_end: periodEndSeconds,
      } as any);
      vi.mocked(prisma.subscription.upsert).mockResolvedValue({} as any);

      // Act
      await subscriptionServices.handleWebhook(payload, signature);

      // Assert
      expect(stripe.webhooks.constructEvent).toHaveBeenCalledWith(
        payload,
        signature,
        "whsec_test_123",
      );
      expect(stripe.subscriptions.retrieve).toHaveBeenCalledWith("sub_123");
      expect(prisma.subscription.upsert).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        create: {
          userId: "user-1",
          stripeCustomerId: "cus_123",
          stripeSubscriptionId: "sub_123",
          status: "ACTIVE",
          currentPeriodEnd: new Date(periodEndSeconds * 1000),
        },
        update: {
          stripeCustomerId: "cus_123",
          stripeSubscriptionId: "sub_123",
          status: "ACTIVE",
          currentPeriodEnd: new Date(periodEndSeconds * 1000),
        },
      });
    });

    it("should handle customer.subscription.deleted and update status to CANCELED", async () => {
      // Arrange
      const payload = Buffer.from("raw-payload");
      const signature = "valid-sig";
      const periodEndSeconds = 1800000000;

      vi.mocked(stripe.webhooks.constructEvent).mockReturnValue({
        type: "customer.subscription.deleted",
        data: {
          object: {
            id: "sub_123",
            status: "canceled",
            current_period_end: periodEndSeconds,
          },
        },
      } as any);
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        id: "db-sub-1",
        stripeSubscriptionId: "sub_123",
      } as any);
      vi.mocked(prisma.subscription.update).mockResolvedValue({} as any);

      // Act
      await subscriptionServices.handleWebhook(payload, signature);

      // Assert
      expect(prisma.subscription.update).toHaveBeenCalledWith({
        where: { stripeSubscriptionId: "sub_123" },
        data: {
          status: SubscriptionStatus.CANCELED,
          currentPeriodEnd: new Date(periodEndSeconds * 1000),
        },
      });
    });

    it("should throw an error when webhook signature verification fails", async () => {
      // Arrange
      const payload = Buffer.from("raw-payload");
      const signature = "invalid-sig";
      vi.mocked(stripe.webhooks.constructEvent).mockImplementation(() => {
        throw new Error("Invalid signature");
      });

      // Act & Assert
      await expect(
        subscriptionServices.handleWebhook(payload, signature),
      ).rejects.toThrow("Invalid signature");
    });
  });

  // === Get Subscription Status ===
  describe("getSubscriptionStatus", () => {
    it("should return isSubscribed: true when status is ACTIVE and currentPeriodEnd is in the future", async () => {
      // Arrange
      const userId = "user-1";
      const futureDate = new Date(Date.now() + 86400000);
      vi.mocked(prisma.subscription.findUniqueOrThrow).mockResolvedValue({
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: futureDate,
      } as any);

      // Act
      const result = await subscriptionServices.getSubscriptionStatus(userId);

      // Assert
      expect(prisma.subscription.findUniqueOrThrow).toHaveBeenCalledWith({
        where: { userId },
      });
      expect(result).toEqual({
        status: SubscriptionStatus.ACTIVE,
        isSubscribed: true,
        currentPeriodEnd: futureDate,
      });
    });

    it("should return isSubscribed: false when status is ACTIVE but currentPeriodEnd is in the past", async () => {
      // Arrange
      const userId = "user-1";
      const pastDate = new Date(Date.now() - 86400000);
      vi.mocked(prisma.subscription.findUniqueOrThrow).mockResolvedValue({
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: pastDate,
      } as any);

      // Act
      const result = await subscriptionServices.getSubscriptionStatus(userId);

      // Assert
      expect(result).toEqual({
        status: SubscriptionStatus.ACTIVE,
        isSubscribed: false,
        currentPeriodEnd: pastDate,
      });
    });

    it("should throw an error when no subscription record exists for the user", async () => {
      // Arrange
      const userId = "user-no-sub";
      vi.mocked(prisma.subscription.findUniqueOrThrow).mockRejectedValue(
        new Error("No Subscription found"),
      );

      // Act & Assert
      await expect(
        subscriptionServices.getSubscriptionStatus(userId),
      ).rejects.toThrow("No Subscription found");
    });
  });

  // === Cancel Subscription ===
  describe("cancelSubscription", () => {
    it("should cancel the subscription in Stripe and return the canceled subscription", async () => {
      // Arrange
      const userId = "user-1";
      const canceledSub = { id: "sub_123", status: "canceled" };
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        userId,
        stripeSubscriptionId: "sub_123",
      } as any);
      vi.mocked(stripe.subscriptions.cancel).mockResolvedValue(
        canceledSub as any,
      );

      // Act
      const result = await subscriptionServices.cancelSubscription(userId);

      // Assert
      expect(prisma.subscription.findUnique).toHaveBeenCalledWith({
        where: { userId },
      });
      expect(stripe.subscriptions.cancel).toHaveBeenCalledWith("sub_123");
      expect(result).toEqual(canceledSub);
    });

    it("should throw an error when no subscription exists", async () => {
      // Arrange
      const userId = "user-no-sub";
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue(null);

      // Act & Assert
      await expect(
        subscriptionServices.cancelSubscription(userId),
      ).rejects.toThrow("No active subscription found to cancel.");
      expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
    });

    it("should throw an error when stripeSubscriptionId is missing", async () => {
      // Arrange
      const userId = "user-1";
      vi.mocked(prisma.subscription.findUnique).mockResolvedValue({
        userId,
        stripeSubscriptionId: null,
      } as any);

      // Act & Assert
      await expect(
        subscriptionServices.cancelSubscription(userId),
      ).rejects.toThrow("No Stripe subscription found for this user.");
      expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
    });
  });
});
