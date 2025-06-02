import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

// 获取用户图表列表
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";

    const skip = (page - 1) * limit;

    const where = {
      userId: session.user.id,
      ...(search && {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }),
      ...(category && { category }),
    };

    const [charts, total] = await Promise.all([
      prisma.chart.findMany({
        where,
        select: {
          id: true,
          title: true,
          description: true,
          chartType: true,
          isPublic: true,
          viewCount: true,
          tags: true,
          category: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.chart.count({ where }),
    ]);

    return NextResponse.json({
      charts,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("获取图表列表错误:", error);
    return NextResponse.json({ error: "获取图表列表失败" }, { status: 500 });
  }
}

// 创建新图表分享链接
const shareSchema = z.object({
  chartId: z.string(),
  isPublic: z.boolean(),
});

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = await request.json();
    const { chartId, isPublic } = shareSchema.parse(body);

    // 验证图表所有权
    const chart = await prisma.chart.findFirst({
      where: {
        id: chartId,
        userId: session.user.id,
      },
    });

    if (!chart) {
      return NextResponse.json({ error: "图表不存在" }, { status: 404 });
    }

    // 更新分享设置
    const updatedChart = await prisma.chart.update({
      where: { id: chartId },
      data: {
        isPublic,
        shareToken: isPublic ? chart.shareToken || generateShareToken() : null,
      },
    });

    return NextResponse.json({
      success: true,
      shareUrl: isPublic ? `/share/${updatedChart.shareToken}` : null,
    });
  } catch (error) {
    console.error("分享图表错误:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: "分享设置失败" }, { status: 500 });
  }
}

function generateShareToken() {
  return (
    Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15)
  );
}
