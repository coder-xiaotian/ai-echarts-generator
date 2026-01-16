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
    const { id, messages } = request.validatedData;
    const dataInfo = messages[0].experimental_attachments[0];
    delete messages[0].experimental_attachments;
    const userId = request.session.user.id;
    const dataEngine = new DataChatEngine(dataInfo.data);
    const stream = dataEngine.processQuery(
      messages,
      [],
      async (newMessages) => {
        const title =
          messages[1]?.content?.length > 50
            ? messages[1]?.content?.substring(0, 50) + "..."
            : messages[1]?.content;
        newMessages.forEach((msg) => {
          delete msg.content;
          delete msg.toolInvocations;
        });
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
