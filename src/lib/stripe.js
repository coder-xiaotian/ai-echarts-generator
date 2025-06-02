import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
});

// 订阅计划配置
export const SUBSCRIPTION_PLANS = {
  FREE: {
    name: "免费版",
    monthlyLimit: 5,
    price: 0,
    features: ["每月5次图表生成", "基础图表类型", "标准AI分析", "图表导出"],
  },
  PRO: {
    name: "专业版",
    monthlyLimit: 100,
    price: 29,
    priceId: process.env.STRIPE_PRO_PRICE_ID,
    features: [
      "每月100次图表生成",
      "高级图表类型",
      "深度AI分析",
      "图表分享",
      "优先支持",
      "API访问",
    ],
  },
  ENTERPRISE: {
    name: "企业版",
    monthlyLimit: -1, // 无限制
    price: 99,
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    features: [
      "无限图表生成",
      "所有图表类型",
      "高级AI分析",
      "团队协作",
      "白标解决方案",
      "专属客服",
      "API无限制",
    ],
  },
};

// 创建订阅会话
export async function createSubscriptionSession(userId, email, planType) {
  const plan = SUBSCRIPTION_PLANS[planType];

  if (!plan || !plan.priceId) {
    throw new Error("无效的订阅计划");
  }

  const session = await stripe.checkout.sessions.create({
    customer_email: email,
    payment_method_types: ["card"],
    line_items: [
      {
        price: plan.priceId,
        quantity: 1,
      },
    ],
    mode: "subscription",
    success_url: `${process.env.NEXTAUTH_URL}/dashboard?payment=success`,
    cancel_url: `${process.env.NEXTAUTH_URL}/pricing?payment=cancelled`,
    metadata: {
      userId,
      planType,
    },
    allow_promotion_codes: true,
    billing_address_collection: "required",
  });

  return session;
}

// 创建客户门户会话
export async function createCustomerPortalSession(customerId) {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.NEXTAUTH_URL}/dashboard`,
  });

  return session;
}

// 获取订阅状态
export async function getSubscriptionStatus(subscriptionId) {
  if (!subscriptionId) return null;

  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    return subscription;
  } catch (error) {
    console.error("获取订阅状态失败:", error);
    return null;
  }
}

// 取消订阅
export async function cancelSubscription(subscriptionId) {
  try {
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
    return subscription;
  } catch (error) {
    console.error("取消订阅失败:", error);
    throw error;
  }
}

// 重新激活订阅
export async function reactivateSubscription(subscriptionId) {
  try {
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: false,
    });
    return subscription;
  } catch (error) {
    console.error("重新激活订阅失败:", error);
    throw error;
  }
}
