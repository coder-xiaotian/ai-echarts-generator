import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createSubscriptionSession } from "@/lib/stripe";
import { z } from "zod";

const subscriptionSchema = z.object({
  planType: z.enum(["PRO", "ENTERPRISE"]),
});

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = await request.json();
    const { planType } = subscriptionSchema.parse(body);

    // 创建Stripe支付会话
    const checkoutSession = await createSubscriptionSession(
      session.user.id,
      session.user.email,
      planType
    );

    return NextResponse.json({
      sessionId: checkoutSession.id,
      url: checkoutSession.url,
    });
  } catch (error) {
    console.error("创建订阅会话失败:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "创建订阅失败，请重试" },
      { status: 500 }
    );
  }
}
