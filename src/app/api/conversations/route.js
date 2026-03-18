import { z } from "zod";
import {
  createAuthenticatedGET,
  createAuthenticatedPOST,
} from "@/lib/api-helpers";
import { prisma } from "@/app/api/_utils/db";
import ApiResponse from "../_utils/response";
import DataChatEngine from "./_utils/DataChatEngine";
import { conversationSchema } from "./[sessionId]/route";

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
      messages: {
        select: {
          hasChart: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  // 格式化数据以匹配前端期望的结构
  const formattedSessions = sessions.map((session) => ({
    id: session.id,
    title: session.title,
    messageCount: session._count.messages,
    hasCharts: session.messages.some((msg) => msg.hasChart),
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  }));

  return ApiResponse.success(formattedSessions);
});

export const POST = createAuthenticatedPOST(
  conversationSchema,
  async function (request) {
    const { id, messages, dataInfo } = request.validatedData;
    const userId = request.session.user.id;
    const dataEngine = new DataChatEngine(dataInfo.data);
    const stream = await dataEngine.processQuery(
      messages,
      [],
      async (newMessages) => {
        const userMsg = newMessages.find((m) => m.role === "user");
        const userText =
          userMsg?.parts?.find((p) => p.type === "text")?.text || "";
        const title =
          userText.length > 50 ? userText.substring(0, 50) + "..." : userText;
        await prisma.chatSession.create({
          data: {
            id,
            userId,
            title,
            data: {
              create: {
                name: dataInfo.name,
                data: dataInfo.data,
                userId,
              },
            },
            messages: {
              createMany: {
                data: newMessages,
              },
            },
          },
        });
      }
    );
    return stream;
  }
);
