"use client";

import { useRouter, useSearchParams } from "next/navigation";
import DataChatInterface from "@/app/chat/_components/DataChatInterface";
import ChatSidebar from "@/app/chat/_components/ChatSidebar";

export default function ChatPage() {
  const searchParams = useSearchParams();

  return (
    <div className="h-full bg-white flex">
      {/* 左侧边栏 */}
      <ChatSidebar className="hidden md:flex" />

      {/* 聊天界面 */}
      <DataChatInterface />
    </div>
  );
}
