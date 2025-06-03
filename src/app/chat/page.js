"use client";

import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import DataChatInterface from "@/app/chat/_components/DataChatInterface";
import ChatSidebar from "@/app/chat/_components/ChatSidebar";

export default function ChatPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSessionId = searchParams.get("session");

  // 检查登录状态
  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              🔐 需要登录
            </h1>
            <p className="text-gray-600 mb-6">
              请先登录以使用AI数据分析对话功能
            </p>
            <div className="space-y-3">
              <button
                onClick={() => router.push("/auth/signin")}
                className="w-full bg-primary-500 text-white py-2 px-4 rounded-lg hover:bg-primary-600 transition-colors"
              >
                去登录
              </button>
              <button
                onClick={() => router.push("/")}
                className="w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors"
              >
                返回首页
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex">
      {/* 左侧边栏 */}
      <ChatSidebar
        currentSessionId={currentSessionId}
        className="hidden md:flex"
      />

      {/* 主聊天区域 */}
      <div className="flex-1 flex flex-col">
        {/* 顶部导航 */}
        <div className="border-b bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                🤖 AI数据分析对话
              </h1>
              <p className="text-sm text-gray-500">
                上传数据，用自然语言与AI对话分析
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-sm text-gray-500">
                👋 {session?.user?.name || session?.user?.email}
              </div>
              <button
                onClick={() => router.push("/")}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                返回首页
              </button>
            </div>
          </div>
        </div>

        {/* 聊天界面 */}
        <div className="flex-1 overflow-hidden">
          <DataChatInterface />
        </div>
      </div>
    </div>
  );
}
