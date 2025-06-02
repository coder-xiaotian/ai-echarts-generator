import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateChartWithAI } from "@/lib/ai-chart-engine";
import { z } from "zod";

const generateSchema = z.object({
  data: z.array(z.record(z.any())).min(1, "数据不能为空"),
  description: z.string().min(1, "请描述您的需求"),
  title: z.string().optional(),
  conversationHistory: z.array(z.any()).optional().default([]),
});

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = await request.json();
    const { data, description, title, conversationHistory } =
      generateSchema.parse(body);

    const startTime = Date.now();

    // 获取用户订阅信息
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: { subscription: true },
    });

    if (!user) {
      return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    }

    // 检查使用限制
    const now = new Date();
    const currentMonth = now.getMonth();
    const lastResetMonth = new Date(user.lastResetDate).getMonth();

    // 如果是新月份，重置使用次数
    if (currentMonth !== lastResetMonth) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          usageCount: 0,
          lastResetDate: now,
        },
      });
      user.usageCount = 0;
    }

    // 检查月度限制
    const monthlyLimit = user.subscription?.monthlyLimit || 5;
    if (user.usageCount >= monthlyLimit) {
      return NextResponse.json(
        {
          error: "本月使用次数已达上限",
          usageCount: user.usageCount,
          monthlyLimit,
          needUpgrade: true,
        },
        { status: 429 }
      );
    }

    // 生成图表
    const result = await generateChartWithAI(
      data,
      description,
      conversationHistory
    );

    const processingTime = Date.now() - startTime;

    // 保存图表到数据库
    const savedChart = await prisma.chart.create({
      data: {
        userId: user.id,
        title: title || result.insights?.chartType || "未命名图表",
        description,
        chartType: result.insights?.chartType || "unknown",
        data,
        config: result.option,
        aiInsights: result.insights,
        conversationHistory,
      },
    });

    // 更新使用次数
    await prisma.user.update({
      where: { id: user.id },
      data: {
        usageCount: user.usageCount + 1,
      },
    });

    // 记录使用日志
    await prisma.usageLog.create({
      data: {
        userId: user.id,
        action: "generate_chart",
        chartType: result.insights?.chartType,
        success: true,
        requestData: {
          dataRows: data.length,
          description: description.substring(0, 100),
        },
        processingTime,
        ip: request.headers.get("x-forwarded-for") || "unknown",
        userAgent: request.headers.get("user-agent") || "unknown",
      },
    });

    return NextResponse.json({
      success: true,
      chartId: savedChart.id,
      result,
      usage: {
        current: user.usageCount + 1,
        limit: monthlyLimit,
      },
    });
  } catch (error) {
    console.error("图表生成错误:", error);

    // 记录错误日志
    if (session?.user) {
      await prisma.usageLog
        .create({
          data: {
            userId: session.user.id,
            action: "generate_chart",
            success: false,
            errorMessage: error.message,
            processingTime: Date.now() - (request.startTime || Date.now()),
          },
        })
        .catch(() => {}); // 忽略日志记录错误
    }

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "图表生成失败，请重试" },
      { status: 500 }
    );
  }
}
