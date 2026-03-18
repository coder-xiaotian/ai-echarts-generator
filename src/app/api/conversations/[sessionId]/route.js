import ApiResponse from "@/app/api/_utils/response";
import {
  createAuthenticatedDELETE,
  createAuthenticatedPOST,
} from "@/lib/api-helpers";
import { createAuthenticatedGET } from "@/lib/api-helpers";
import { prisma } from "@/app/api/_utils/db";
import DataChatEngine from "../_utils/DataChatEngine";
import { z } from "zod";

// 删除指定的聊天会话
export const DELETE = createAuthenticatedDELETE(async function (
  request,
  { params }
) {
  const { sessionId } = await params;
  await prisma.chatSession.delete({
    where: {
      id: sessionId,
      userId: request.session.user.id,
    },
  });

  return ApiResponse.success();
});

// 获取特定会话的详情和消息历史
export const GET = createAuthenticatedGET(async function (request, { params }) {
  const { sessionId } = await params;

  // 获取会话详情
  const session = await prisma.chatSession.findUnique({
    where: {
      id: sessionId,
      userId: request.session.user.id, // 确保用户只能访问自己的会话
    },
    include: {
      messages: {
        orderBy: {
          createdAt: "asc",
        },
      },
      data: {
        select: {
          data: true,
        },
      },
    },
  });

  if (!session) {
    return ApiResponse.error("会话不存在或无权访问");
  }

  session.data = session.data.data;
  return ApiResponse.success(session);
});

export const conversationSchema = z.object({
  id: z.string(),
  messages: z.array(z.any()).min(1, "消息不能为空"),
  dataInfo: z
    .object({
      name: z.string(),
      data: z.any(),
    })
    .optional(),
});
export const POST = createAuthenticatedPOST(
  conversationSchema,
  async function (request, { params }) {
    const { messages } = request.validatedData;
    const userId = request.session.user.id;
    const { sessionId } = await params;

    // 验证会话是否存在且属于当前用户
    const session = await prisma.chatSession.findFirst({
      where: {
        id: sessionId,
        userId: userId,
      },
      select: {
        data: {
          select: {
            data: true,
          },
        },
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!session) {
      return ApiResponse.error("会话不存在或无权访问", 404);
    }

    const chatEngine = new DataChatEngine(session.data.data);
    const stream = await chatEngine.processQuery(
      messages,
      session.messages,
      async (newMessages) => {
        newMessages.forEach((msg) => {
          msg.sessionId = sessionId;
        });
        await prisma.chatMessage.createMany({
          data: newMessages,
        });
      }
    );

    return stream;
  }
);
