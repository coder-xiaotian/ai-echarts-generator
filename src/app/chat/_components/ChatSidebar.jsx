"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardBody,
  Button,
  ScrollShadow,
  Chip,
  Avatar,
} from "@heroui/react";
import {
  Plus,
  MessageSquare,
  BarChart3,
  Clock,
  Trash2,
  Brain,
} from "lucide-react";

export default function ChatSidebar({ currentSessionId, className = "" }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [chats, setChats] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadChats();
  }, []);

  // 监听URL参数变化，当会话切换时可能需要刷新列表
  useEffect(() => {
    // 当前会话ID变化时，如果列表中没有这个会话，重新加载列表
    if (
      currentSessionId &&
      !chats.find((chat) => chat.id === currentSessionId)
    ) {
      loadChats();
    }
  }, [currentSessionId, chats]);

  const loadChats = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/chat/sessions");
      const result = await response.json();

      if (result.success) {
        setChats(result.data);
      }
    } catch (error) {
      console.error("加载聊天记录失败:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    router.push("/chat");
  };

  const handleChatSelect = (sessionId) => {
    console.log("handleChatSelect", sessionId);
    router.push(`/chat?session=${sessionId}`);
  };

  const handleDeleteChat = async (chatId) => {
    if (!confirm("确定要删除这个对话吗？删除后无法恢复。")) return;

    try {
      const response = await fetch(`/api/chat/sessions/${chatId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (result.success) {
        // 从列表中移除删除的会话
        setChats((prev) => prev.filter((chat) => chat.id !== chatId));

        // 如果删除的是当前会话，返回新对话页面
        if (currentSessionId === chatId) {
          router.push("/chat");
        }
      } else {
        alert(`删除失败: ${result.message}`);
      }
    } catch (error) {
      console.error("删除会话失败:", error);
      alert("删除会话时发生错误，请稍后重试");
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString("zh-CN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffDays === 1) {
      return "昨天";
    } else if (diffDays < 7) {
      return `${diffDays}天前`;
    } else {
      return date.toLocaleDateString("zh-CN", {
        month: "short",
        day: "numeric",
      });
    }
  };

  const truncateTitle = (title, maxLength = 20) => {
    return title.length > maxLength ? title.slice(0, maxLength) + "..." : title;
  };

  return (
    <div className={`w-80 bg-gray-50 border-r flex flex-col ${className}`}>
      {/* 头部 */}
      <div className="p-4 border-b bg-white">
        <div className="flex items-center gap-3 mb-4">
          <Avatar
            size="sm"
            icon={<Brain className="w-4 h-4" />}
            color="primary"
          />
          <div>
            <h2 className="font-semibold text-gray-900">数据对话</h2>
            <p className="text-xs text-gray-500">AI数据分析助手</p>
          </div>
        </div>

        <Button
          color="primary"
          variant="flat"
          startContent={<Plus className="w-4 h-4" />}
          onClick={handleNewChat}
          className="w-full"
        >
          新建对话
        </Button>
      </div>

      {/* 聊天列表 */}
      <ScrollShadow className="flex-1 p-2">
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <div className="text-sm text-gray-500">加载中...</div>
          </div>
        ) : chats.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500 mb-2">还没有对话记录</p>
            <p className="text-xs text-gray-400">点击"新建对话"开始</p>
          </div>
        ) : (
          <div className="space-y-2">
            {chats.map((chat) => (
              <Card
                key={chat.id}
                isHovered={currentSessionId === chat.id}
                className={`cursor-pointer w-full transition-all group ${
                  currentSessionId === chat.id
                    ? "bg-primary-50 border-primary-200"
                    : "hover:bg-gray-100"
                }`}
              >
                <CardBody
                  className="p-3"
                  onClick={() => handleChatSelect(chat.id)}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm text-gray-900 truncate">
                        {truncateTitle(chat.title || "新对话")}
                      </h4>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {chat.lastMessage || "开始新的数据分析对话..."}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        color="danger"
                        onPress={() => {
                          handleDeleteChat(chat.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-gray-400" />
                      <span className="text-xs text-gray-400">
                        {formatTime(chat.updatedAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {chat.hasCharts && (
                        <Chip
                          size="sm"
                          variant="flat"
                          color="primary"
                          startContent={<BarChart3 className="w-2 h-2" />}
                        >
                          图表
                        </Chip>
                      )}
                      {chat.messageCount && (
                        <Chip size="sm" variant="flat" color="default">
                          {chat.messageCount}
                        </Chip>
                      )}
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </ScrollShadow>

      {/* 底部信息 */}
      <div className="p-4 border-t bg-white">
        <div className="text-xs text-gray-500 text-center">
          {session?.user?.name && (
            <p className="mb-1">👋 {session.user.name}</p>
          )}
          <p>
            今日已分析{" "}
            {
              chats.filter((chat) => {
                const today = new Date().toDateString();
                return new Date(chat.createdAt).toDateString() === today;
              }).length
            }{" "}
            个数据集
          </p>
        </div>
      </div>
    </div>
  );
}
