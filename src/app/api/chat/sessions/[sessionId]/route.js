import { createAuthenticatedDELETE } from "@/lib/api-helpers";
import { createAuthenticatedGET } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

// 删除指定的聊天会话
export const DELETE = createAuthenticatedDELETE(async function (
  request,
  { params }
) {
  const { sessionId } = await params;

  // 首先验证会话是否存在且属于当前用户
  const session = await prisma.chatSession.findUnique({
    where: {
      id: sessionId,
      userId: request.session.user.id, // 确保用户只能删除自己的会话
    },
  });

  if (!session) {
    return NextResponse.json(
      { success: false, message: "会话不存在或无权删除" },
      { status: 404 }
    );
  }

  // 直接删除会话，级联删除会自动处理相关消息
  await prisma.chatSession.delete({
    where: {
      id: sessionId,
      userId: request.session.user.id,
    },
  });

  return NextResponse.json({
    success: true,
    message: "会话已成功删除",
  });
});

// 获取特定会话的详情和消息历史
export const GET = createAuthenticatedGET(async function (request, { params }) {
  const { sessionId } = await params;

  try {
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
      },
    });

    if (!session) {
      return NextResponse.json(
        { success: false, message: "会话不存在或无权访问" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        session,
        messages: session.messages,
      },
    });
  } catch (error) {
    console.error("获取会话详情失败:", error);
    return NextResponse.json(
      { success: false, message: "获取会话详情失败" },
      { status: 500 }
    );
  }
});
