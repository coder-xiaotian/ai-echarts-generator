"use client";

import { useRouter, useSearchParams } from "next/navigation";
import DataChatInterface from "@/app/chats/_components/DataChatInterface";
import ChatSidebar from "@/app/chats/_components/ChatSidebar";

export default function ChatPage() {
  const searchParams = useSearchParams();

  return (
    <div className="h-full bg-white flex">
      {/* 左侧边栏 */}
      <ChatSidebar className="hidden md:flex" currentSessionId={searchParams.get("session")} />

      {/* 聊天界面 */}
      <DataChatInterface />
    </div>
  );
}
