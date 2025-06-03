import { z } from "zod";
import {
  createAuthenticatedGET,
  createAuthenticatedPOST,
} from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

// 获取用户的聊天会话列表
export const GET = createAuthenticatedGET(async function (request) {
  const userId = request.session.user.id;

  const sessions = await prisma.chatSession.findMany({
    where: {
      userId,
    },
    include: {
      _count: {
        select: {
          messages: true,
        },
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  // 格式化数据以匹配前端期望的结构
  const formattedSessions = sessions.map((session) => ({
    id: session.id,
    title: session.title,
    lastMessage: session.lastMessage,
    hasCharts: session.hasCharts,
    messageCount: session._count.messages,
    dataInfo: session.dataInfo,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  }));

  return NextResponse.json({
    success: true,
    data: formattedSessions,
  });
});

const createSessionSchema = z.object({
  title: z.string().optional(),
  dataInfo: z
    .object({
      rows: z.number(),
      columns: z.number(),
      columnNames: z.array(z.string()),
    })
    .optional(),
});

// 创建新的聊天会话
export const POST = createAuthenticatedPOST(
  createSessionSchema,
  async function (request) {
    const { title, dataInfo } = request.validatedData;
    const userId = request.session.user.id;

    const newSession = await prisma.chatSession.create({
      data: {
        userId,
        title: title || "新的数据分析",
        lastMessage: "开始新的数据分析对话...",
        hasCharts: false,
        dataInfo: dataInfo || null,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: newSession.id,
        title: newSession.title,
        lastMessage: newSession.lastMessage,
        hasCharts: newSession.hasCharts,
        messageCount: 0,
        dataInfo: newSession.dataInfo,
        createdAt: newSession.createdAt,
        updatedAt: newSession.updatedAt,
      },
    });
  }
);
