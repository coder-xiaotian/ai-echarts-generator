import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/app/api/_utils/db";

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(request) {
  try {
    const body = await request.text();
    const signature = headers().get("stripe-signature");

    if (!signature || !webhookSecret) {
      console.error("Missing signature or webhook secret");
      return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err.message);
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    console.log("Stripe webhook event:", event.type);

    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutSessionCompleted(event.data.object);
        break;

      case "customer.subscription.created":
      case "customer.subscription.updated":
        await handleSubscriptionUpdate(event.data.object);
        break;

      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object);
        break;

      case "invoice.payment_succeeded":
        await handlePaymentSucceeded(event.data.object);
        break;

      case "invoice.payment_failed":
        await handlePaymentFailed(event.data.object);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook处理错误:", error);
    return NextResponse.json({ error: "Webhook处理失败" }, { status: 500 });
  }
}

async function handleCheckoutSessionCompleted(session) {
  const { metadata, customer, subscription } = session;
  const { userId, planType } = metadata;

  if (!userId || !planType) {
    console.error("Missing metadata in checkout session");
    return;
  }

  try {
    // 获取订阅详情
    const stripeSubscription = await stripe.subscriptions.retrieve(
      subscription
    );

    // 更新用户订阅信息
    await prisma.subscription.upsert({
      where: { userId },
      update: {
        plan: planType,
        status: "ACTIVE",
        stripeCustomerId: customer,
        stripeSubscriptionId: subscription,
        stripePriceId: stripeSubscription.items.data[0].price.id,
        stripeCurrentPeriodStart: new Date(
          stripeSubscription.current_period_start * 1000
        ),
        stripeCurrentPeriodEnd: new Date(
          stripeSubscription.current_period_end * 1000
        ),
        monthlyLimit: getMonthlyLimit(planType),
        prioritySupport: planType !== "FREE",
        apiAccess: planType !== "FREE",
        teamFeatures: planType === "ENTERPRISE",
      },
      create: {
        userId,
        plan: planType,
        status: "ACTIVE",
        stripeCustomerId: customer,
        stripeSubscriptionId: subscription,
        stripePriceId: stripeSubscription.items.data[0].price.id,
        stripeCurrentPeriodStart: new Date(
          stripeSubscription.current_period_start * 1000
        ),
        stripeCurrentPeriodEnd: new Date(
          stripeSubscription.current_period_end * 1000
        ),
        monthlyLimit: getMonthlyLimit(planType),
        prioritySupport: planType !== "FREE",
        apiAccess: planType !== "FREE",
        teamFeatures: planType === "ENTERPRISE",
      },
    });

    console.log(`订阅已激活 - 用户: ${userId}, 计划: ${planType}`);
  } catch (error) {
    console.error("处理checkout.session.completed失败:", error);
  }
}

async function handleSubscriptionUpdate(subscription) {
  const { customer, id, status, current_period_start, current_period_end } =
    subscription;

  try {
    // 通过Stripe客户ID查找用户
    const userSubscription = await prisma.subscription.findFirst({
      where: { stripeCustomerId: customer },
    });

    if (!userSubscription) {
      console.error("未找到对应的用户订阅");
      return;
    }

    // 更新订阅状态
    await prisma.subscription.update({
      where: { id: userSubscription.id },
      data: {
        status: mapStripeStatus(status),
        stripeCurrentPeriodStart: new Date(current_period_start * 1000),
        stripeCurrentPeriodEnd: new Date(current_period_end * 1000),
      },
    });

    console.log(`订阅已更新 - ID: ${id}, 状态: ${status}`);
  } catch (error) {
    console.error("处理subscription.updated失败:", error);
  }
}

async function handleSubscriptionDeleted(subscription) {
  const { customer } = subscription;

  try {
    // 通过Stripe客户ID查找用户
    const userSubscription = await prisma.subscription.findFirst({
      where: { stripeCustomerId: customer },
    });

    if (!userSubscription) {
      console.error("未找到对应的用户订阅");
      return;
    }

    // 降级到免费计划
    await prisma.subscription.update({
      where: { id: userSubscription.id },
      data: {
        plan: "FREE",
        status: "CANCELED",
        monthlyLimit: 5,
        prioritySupport: false,
        apiAccess: false,
        teamFeatures: false,
        stripeSubscriptionId: null,
        stripePriceId: null,
      },
    });

    console.log(`订阅已取消 - 客户: ${customer}`);
  } catch (error) {
    console.error("处理subscription.deleted失败:", error);
  }
}

async function handlePaymentSucceeded(invoice) {
  const { customer, subscription } = invoice;

  try {
    // 重置使用次数（新的计费周期开始）
    const userSubscription = await prisma.subscription.findFirst({
      where: { stripeCustomerId: customer },
      include: { user: true },
    });

    if (userSubscription) {
      await prisma.user.update({
        where: { id: userSubscription.userId },
        data: {
          usageCount: 0,
          lastResetDate: new Date(),
        },
      });

      console.log(
        `支付成功，已重置使用次数 - 用户: ${userSubscription.userId}`
      );
    }
  } catch (error) {
    console.error("处理payment_succeeded失败:", error);
  }
}

async function handlePaymentFailed(invoice) {
  const { customer } = invoice;

  try {
    // 可以在这里发送邮件通知或其他处理
    console.log(`支付失败 - 客户: ${customer}`);

    // 可选：暂时限制服务使用
    const userSubscription = await prisma.subscription.findFirst({
      where: { stripeCustomerId: customer },
    });

    if (userSubscription) {
      await prisma.subscription.update({
        where: { id: userSubscription.id },
        data: {
          status: "PAST_DUE",
        },
      });
    }
  } catch (error) {
    console.error("处理payment_failed失败:", error);
  }
}

function getMonthlyLimit(planType) {
  switch (planType) {
    case "PRO":
      return 100;
    case "ENTERPRISE":
      return -1; // 无限制
    default:
      return 5;
  }
}

function mapStripeStatus(stripeStatus) {
  switch (stripeStatus) {
    case "active":
      return "ACTIVE";
    case "canceled":
      return "CANCELED";
    case "past_due":
      return "PAST_DUE";
    case "unpaid":
      return "UNPAID";
    case "incomplete":
      return "INCOMPLETE";
    default:
      return "ACTIVE";
  }
}
