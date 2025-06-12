import { createAuthenticatedGET } from "@/lib/api-helpers";
import { prisma } from "@/app/api/_utils/db";
import { NextResponse } from "next/server";

export const GET = createAuthenticatedGET(async function (request) {
  const userId = request.session.user.id;

  try {
    // 获取用户信息和订阅状态
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
      },
    });

    if (!user) {
      return NextResponse.json({
        success: false,
        error: "用户不存在",
      });
    }

    // 统计会话数量
    const totalSessions = await prisma.chatSession.count({
      where: { userId },
    });

    // 统计有图表的会话数量
    const sessionsWithCharts = await prisma.chatSession.count({
      where: { userId, hasCharts: true },
    });

    // 统计最近一周的会话数量
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const recentSessions = await prisma.chatSession.count({
      where: {
        userId,
        updatedAt: {
          gte: weekAgo,
        },
      },
    });

    // 统计总消息数量
    const totalMessages = await prisma.chatMessage.count({
      where: {
        session: {
          userId,
        },
      },
    });

    // 统计用户消息数量
    const userMessages = await prisma.chatMessage.count({
      where: {
        session: {
          userId,
        },
        type: "USER",
      },
    });

    // 统计AI回复数量
    const aiMessages = await prisma.chatMessage.count({
      where: {
        session: {
          userId,
        },
        type: "AI",
      },
    });

    // 统计生成的图表数量
    const totalCharts = await prisma.chatMessage.count({
      where: {
        session: {
          userId,
        },
        type: "AI",
        chartConfig: {
          not: null,
        },
      },
    });

    // 计算本月使用情况
    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);

    const monthlyUsage = await prisma.chatMessage.count({
      where: {
        session: {
          userId,
        },
        type: "USER",
        createdAt: {
          gte: currentMonth,
        },
      },
    });

    // 订阅信息
    const subscription = user.subscription;
    const plan = subscription?.plan || "FREE";
    const monthlyLimit = subscription?.monthlyLimit || 5;

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          usageCount: monthlyUsage,
        },
        subscription: {
          plan,
          monthlyLimit,
          current: monthlyUsage,
          prioritySupport: subscription?.prioritySupport || false,
          apiAccess: subscription?.apiAccess || false,
          teamFeatures: subscription?.teamFeatures || false,
        },
        statistics: {
          totalSessions,
          sessionsWithCharts,
          recentSessions,
          totalMessages,
          userMessages,
          aiMessages,
          totalCharts,
          monthlyUsage,
        },
      },
    });
  } catch (error) {
    console.error("获取用户统计失败:", error);
    return NextResponse.json({
      success: false,
      error: "获取统计信息失败",
    });
  }
});
