"use client";

import { useState, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Card,
  CardBody,
  Button,
  Input,
  Avatar,
  Chip,
  ScrollShadow,
  Spinner,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
} from "@heroui/react";
import { Send, BarChart3, Brain, Upload } from "lucide-react";
import ChartPreview from "../../../components/ChartPreview";
import DataUploader from "../../../components/DataUploader";

export default function DataChatInterface() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentData, setCurrentData] = useState(null);
  const [showDataUploader, setShowDataUploader] = useState(false);
  const [isSessionLoading, setIsSessionLoading] = useState(false);
  const isNewSession = useRef(false);
  const messagesEndRef = useRef(null);

  // 从URL获取当前会话ID
  const currentSessionId = searchParams.get("session");

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 监听URL中session参数的变化
  useEffect(() => {
    if (currentSessionId && !isNewSession.current) {
      loadSessionHistory(currentSessionId);
    } else if (!currentSessionId) {
      // 没有session参数时，重置为新对话
      resetToNewChat();
    }
  }, [currentSessionId]);

  // 初始欢迎消息
  useEffect(() => {
    if (messages.length === 0 && !currentSessionId) {
      setMessages([
        {
          id: 1,
          type: "ai",
          content:
            "👋 你好！我是你的数据分析助手。上传数据后，你可以用自然语言和我对话，我会帮你分析数据并生成可视化图表。",
          timestamp: new Date(),
        },
      ]);
    }
  }, [messages.length, currentSessionId]);

  const resetToNewChat = () => {
    setCurrentData(null);
    isNewSession.current = false;
    setMessages([
      {
        id: 1,
        type: "ai",
        content:
          "👋 你好！我是你的数据分析助手。上传数据后，你可以用自然语言和我对话，我会帮你分析数据并生成可视化图表。",
        timestamp: new Date(),
      },
    ]);
  };

  const loadSessionHistory = async (sessionId) => {
    setIsSessionLoading(true);
    try {
      const response = await fetch(`/api/chat/sessions/${sessionId}`);
      const result = await response.json();

      if (result.success) {
        // 如果有数据信息，设置当前数据
        if (result.data.session.dataInfo) {
          // 这里我们需要重构数据格式，因为只保存了基本信息
          // 实际应用中可能需要用户重新上传数据或者保存完整数据
          const dataInfo = result.data.session.dataInfo;
          setCurrentData(null); // 暂时设为null，提示用户重新上传
        }

        // 设置消息历史
        const formattedMessages = result.data.messages.map((msg) => ({
          id: msg.id,
          type: msg.type.toLowerCase(),
          content: msg.content,
          timestamp: new Date(msg.createdAt),
          chart: msg.chartConfig,
        }));

        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error("加载会话历史失败:", error);
    } finally {
      setIsSessionLoading(false);
    }
  };

  const handleDataUpload = (data) => {
    setCurrentData(data);
    setShowDataUploader(false);

    // 添加数据上传成功消息
    const dataInfo = `✅ 数据已上传成功！共 ${data.length - 1} 行，${
      data[0].length
    } 列数据。
    
列名：${data[0].join(", ")}

现在你可以：
• 问我关于数据的任何问题
• 要求生成特定的图表
• 让我分析数据趋势
• 探索数据中的关系`;

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        type: "ai",
        content: dataInfo,
        timestamp: new Date(),
        hasData: true,
      },
    ]);
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    if (!currentData) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          type: "ai",
          content: "请先上传数据文件，然后我们就可以开始对话分析了！",
          timestamp: new Date(),
        },
      ]);
      return;
    }

    const userMessage = {
      id: Date.now(),
      type: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const requestBody = {
        message: input,
        data: currentData,
        conversationHistory: messages.slice(-10), // 保持最近10条消息
      };

      // 如果有当前sessionId，添加到请求中
      if (currentSessionId) {
        requestBody.sessionId = currentSessionId;
      }

      const response = await fetch("/api/chat/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (result.success) {
        // 如果是新会话，直接通过路由跳转到新会话URL
        if (
          result.data.sessionId &&
          !currentSessionId &&
          result.data.isNewSession
        ) {
          // 先添加AI回复到当前消息列表
          const aiMessage = {
            id: Date.now() + 1,
            type: "ai",
            content: result.data.response,
            timestamp: new Date(),
            chart: result.data.chart,
          };
          setMessages((prev) => [...prev, aiMessage]);

          // 标记为新会话，避免加载历史记录
          isNewSession.current = true;

          // 然后跳转到新会话URL，使用replace避免历史记录混乱
          router.replace(`/chat?session=${result.data.sessionId}`);
          return;
        }

        const aiMessage = {
          id: Date.now() + 1,
          type: "ai",
          content: result.data.response,
          timestamp: new Date(),
          chart: result.data.chart,
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          type: "ai",
          content: `抱歉，分析过程中出现了错误：${error.message}`,
          timestamp: new Date(),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getSampleQuestions = () => [
    "帮我分析一下数据的整体趋势",
    "生成一个销售对比的柱状图",
    "数据中哪个指标变化最大？",
    "创建一个显示占比的饼图",
    "分析各类别之间的相关性",
  ];

  if (isSessionLoading) {
    return (
      <div className="flex flex-col h-full justify-center items-center">
        <Spinner size="lg" />
        <p className="mt-4 text-gray-500">加载对话历史中...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-h-screen">
      {/* 聊天消息区域 */}
      <ScrollShadow className="flex-1 p-4 space-y-4 overflow-y-auto">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.type === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`flex max-w-4xl ${
                message.type === "user" ? "flex-row-reverse" : "flex-row"
              } gap-3`}
            >
              <Avatar
                size="sm"
                src={message.type === "user" ? session?.user?.image : null}
                icon={
                  message.type === "ai" ? <Brain className="w-4 h-4" /> : null
                }
                color={message.type === "ai" ? "primary" : "default"}
                className="flex-shrink-0"
              />

              <div
                className={`flex flex-col ${
                  message.type === "user" ? "items-end" : "items-start"
                } max-w-full`}
              >
                <Card
                  className={`${
                    message.type === "user"
                      ? "bg-primary-500 text-white"
                      : message.isError
                      ? "bg-danger-50 border-danger-200"
                      : "bg-default-50"
                  }`}
                >
                  <CardBody className="p-3">
                    <pre className="whitespace-pre-wrap font-sans text-sm">
                      {message.content}
                    </pre>
                  </CardBody>
                </Card>

                {/* 图表显示 */}
                {message.chart && (
                  <div className="mt-3 w-full">
                    <Card>
                      <CardBody className="p-4">
                        <ChartPreview
                          option={message.chart.option}
                          analysis={message.chart.insights}
                        />
                      </CardBody>
                    </Card>
                  </div>
                )}

                <span className="text-xs text-gray-500 mt-1">
                  {message.timestamp.toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="flex gap-3">
              <Avatar
                size="sm"
                icon={<Brain className="w-4 h-4" />}
                color="primary"
              />
              <Card className="bg-default-50">
                <CardBody className="p-3 flex flex-row items-center gap-2">
                  <Spinner size="sm" />
                  <span className="text-sm text-gray-600">AI正在分析中...</span>
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </ScrollShadow>

      {/* 快速问题建议 */}
      {currentData && messages.length <= 2 && (
        <div className="p-4 border-t">
          <p className="text-sm text-gray-600 mb-2">💡 试试这些问题：</p>
          <div className="flex flex-wrap gap-2">
            {getSampleQuestions().map((question, index) => (
              <Chip
                key={index}
                size="sm"
                variant="flat"
                className="cursor-pointer hover:bg-primary-100"
                onClick={() => setInput(question)}
              >
                {question}
              </Chip>
            ))}
          </div>
        </div>
      )}

      {/* 输入区域 */}
      <div className="p-4 border-t bg-white">
        <div className="flex gap-2 items-center">
          {!currentData && (
            <Button
              color="secondary"
              variant="flat"
              startContent={<Upload className="w-4 h-4" />}
              onClick={() => setShowDataUploader(true)}
              size="sm"
            >
              上传数据
            </Button>
          )}

          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={
              currentData ? "和数据对话，问我任何问题..." : "请先上传数据文件"
            }
            disabled={isLoading || !currentData}
            className="flex-1"
            size="sm"
          />

          <Button
            color="primary"
            isIconOnly
            onClick={handleSendMessage}
            disabled={isLoading || !input.trim() || !currentData}
            size="sm"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>

        {currentData && (
          <div className="mt-2 flex items-center gap-2">
            <Chip
              size="sm"
              color="success"
              variant="flat"
              startContent={<BarChart3 className="w-3 h-3" />}
            >
              数据已加载: {currentData.length - 1} 行 × {currentData[0].length}{" "}
              列
            </Chip>
            <Button
              size="sm"
              variant="light"
              color="secondary"
              onClick={() => setCurrentData(null)}
            >
              重新上传
            </Button>
          </div>
        )}
      </div>

      {/* 数据上传弹窗 */}
      <Modal
        isOpen={showDataUploader}
        onOpenChange={setShowDataUploader}
        size="2xl"
        scrollBehavior="inside"
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                上传数据文件
              </ModalHeader>
              <ModalBody>
                <DataUploader
                  onDataLoad={handleDataUpload}
                  onCancel={onClose}
                />
              </ModalBody>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
