"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Card,
  CardBody,
  Button,
  Input,
  Avatar,
  Chip,
  ScrollShadow,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
} from "@heroui/react";
import {
  Send,
  BarChart3,
  Brain,
  Upload,
  Zap,
  Database,
  User,
} from "lucide-react";
import ChartPreview from "../../../components/ChartPreview";
import DataUploader from "../../../components/DataUploader";
import Spinner from "@/app/_ui/spinner";
import useQuery from "@/app/_hooks/useQuery";
import { useChat } from "@ai-sdk/react";

export default function DataChatInterface() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showDataUploader, setShowDataUploader] = useState(false);
  const messagesEndRef = useRef(null);

  const [dataFile, setDataFile] = useState(null);
  // 从URL获取当前会话ID
  const currentSessionId = searchParams.get("session");
  const {
    data: sessionData,
    isLoading: isSessionLoading,
    setData: setSessionData,
  } = useQuery(`/conversations/${currentSessionId}`, {
    initialData: initData(),
    enabled: () => {
      return !!currentSessionId;
    },
  });
  const {
    messages,
    setMessages,
    input,
    handleInputChange,
    handleSubmit,
    error,
    status,
    id,
  } = useChat({
    id: currentSessionId,
    api:
      "/api/conversations" + (currentSessionId ? `/${currentSessionId}` : ""),
    sendExtraMessageFields: true,
    onFinish: () => {
      if (!currentSessionId) {
        router.replace(`/chat?session=${id}`);
      }
      setMessages((prevMsgs) => {
        setSessionData((prev) => {
          return {
            ...prev,
            messages: [...prev.messages, ...prevMsgs],
          };
        });
        return [];
      });
    },
  });
  const displayMessages = useMemo(() => {
    return [...sessionData.messages, ...messages];
  }, [sessionData?.messages, messages]);
  async function handleChartSubmit(e) {
    handleSubmit(
      e,
      dataFile
        ? {
            experimental_attachments: [dataFile],
          }
        : undefined
    );
  }

  function initData() {
    return {
      messages: [
        {
          id: 1,
          role: "assistant",
          parts: [
            {
              type: "text",
              text: "👋 你好！我是你的数据分析助手。上传数据后，你可以用自然语言和我对话，我会帮你分析数据并生成可视化图表。",
            },
          ],
        },
      ],
    };
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [displayMessages]);

  // 监听URL中session参数的变化
  useEffect(() => {
    if (!currentSessionId) {
      // 没有session参数时，重置为新对话
      resetToNewChat();
    }
  }, [currentSessionId]);

  const resetToNewChat = () => {
    setSessionData(initData());
  };

  const handleDataUpload = (file) => {
    setDataFile(file);
    setShowDataUploader(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleChartSubmit(e);
    }
  };

  const getSampleQuestions = () => [
    "帮我分析一下数据的整体趋势",
    "生成一个销售对比的柱状图",
    "数据中哪个指标变化最大？",
    "创建一个显示占比的饼图",
    "分析各类别之间的相关性",
  ];

  return (
    <Spinner
      isLoading={isSessionLoading || status === "submitted"}
      className="grow flex flex-col"
    >
      {/* 聊天消息区域 */}
      <ScrollShadow className="grow p-4 space-y-4 overflow-y-auto">
        {!error &&
          displayMessages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`flex max-w-4xl ${
                  message.role === "user" ? "flex-row-reverse" : "flex-row"
                } gap-3`}
              >
                <Avatar
                  size="sm"
                  icon={
                    message.role === "assistant" || message.role === "tool" ? (
                      <Brain className="w-4 h-4" />
                    ) : message.role === "user" ? (
                      <User className="w-4 h-4" />
                    ) : null
                  }
                  color={
                    message.role === "assistant" || message.role === "tool"
                      ? "primary"
                      : message.role === "user"
                      ? "secondary"
                      : "default"
                  }
                  className="flex-shrink-0"
                />

                <div
                  className={`flex flex-col ${
                    message.role === "user" ? "items-end" : "items-start"
                  } max-w-full`}
                >
                  <Card
                    className={`${
                      message.role === "user"
                        ? "bg-primary-500 text-white"
                        : "bg-default-50"
                    }`}
                  >
                    <CardBody className="space-y-2">
                      {message.role === "assistant" &&
                        (!message.parts || message.parts.length === 0) &&
                        message.tool_calls && (
                          <div className="space-y-2">
                            {message.tool_calls.map((toolCall, index) => {
                              const getFunctionInfo = (functionName) => {
                                switch (functionName) {
                                  case "get_data_summary":
                                    return {
                                      name: "数据总结",
                                      icon: <Database className="w-4 h-4" />,
                                      description: "分析数据结构和内容",
                                    };
                                  case "generateChartOptions":
                                    return {
                                      name: "生成图表",
                                      icon: <BarChart3 className="w-4 h-4" />,
                                      description: "生成图表配置",
                                    };
                                  default:
                                    return {
                                      name: functionName,
                                      icon: <Zap className="w-4 h-4" />,
                                      description: "执行函数",
                                    };
                                }
                              };

                              const functionInfo = getFunctionInfo(
                                toolCall.function.name
                              );

                              return (
                                <div
                                  key={index}
                                  className="flex items-center gap-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800"
                                >
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                                    <div className="text-blue-600 dark:text-blue-400">
                                      {functionInfo.icon}
                                    </div>
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-blue-700 dark:text-blue-300 font-medium text-sm">
                                        {functionInfo.name}
                                      </span>
                                      {toolCall.function.arguments &&
                                        toolCall.function.arguments !==
                                          "{}" && (
                                          <Chip
                                            size="sm"
                                            variant="flat"
                                            color="primary"
                                          >
                                            {(() => {
                                              try {
                                                const args = JSON.parse(
                                                  toolCall.function.arguments
                                                );
                                                return (
                                                  args.query || "处理中..."
                                                );
                                              } catch {
                                                return "处理中...";
                                              }
                                            })()}
                                          </Chip>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                      {functionInfo.description}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                      {message.hasChart && (
                        <ChartPreview option={message.content.option} />
                      )}
                      {message.parts && message.parts.length > 0 && (
                        <pre className="whitespace-pre-wrap font-sans text-sm">
                          {message.parts
                            .filter((part) => part.type === "text")
                            .map((part) => part.text)
                            .join("")}
                        </pre>
                      )}
                    </CardBody>
                  </Card>
                  <span
                    className="text-xs text-gray-500 mt-1"
                    suppressHydrationWarning
                  >
                    {typeof message.createdAt === "string"
                      ? new Date(message.createdAt).toLocaleTimeString()
                      : message.createdAt?.toLocaleTimeString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        <div ref={messagesEndRef} />
      </ScrollShadow>

      {/* 快速问题建议 */}
      {sessionData.rawData && sessionData.messages.length <= 2 && (
        <div className="p-4 border-t">
          <p className="text-sm text-gray-600 mb-2">💡 试试这些问题：</p>
          <div className="flex flex-wrap gap-2">
            {getSampleQuestions().map((question, index) => (
              <Chip
                key={index}
                size="sm"
                variant="flat"
                className="cursor-pointer hover:bg-primary-100"
                onPress={() =>
                  handleInputChange({ target: { value: question } })
                }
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
          {!sessionData.rawData && (
            <Button
              color="secondary"
              variant="flat"
              startContent={<Upload className="w-4 h-4" />}
              onPress={() => setShowDataUploader(true)}
              size="sm"
            >
              上传数据
            </Button>
          )}

          <Input
            value={input}
            onChange={handleInputChange}
            onKeyUp={handleKeyPress}
            placeholder={
              sessionData.rawData
                ? "和数据对话，问我任何问题..."
                : "请先上传数据文件"
            }
            className="flex-1"
            size="sm"
          />

          <Button
            color="primary"
            isIconOnly
            onPress={handleChartSubmit}
            disabled={!input.trim() || !sessionData.rawData}
            size="sm"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>

        {sessionData.rawData && (
          <div className="mt-2 flex items-center gap-2">
            <Chip
              size="sm"
              color="success"
              variant="flat"
              startContent={<BarChart3 className="w-3 h-3" />}
            >
              数据已加载: {sessionData.rawData.length - 1} 行 ×{" "}
              {sessionData.rawData[0].length} 列
            </Chip>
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
            <ModalContent>
              <ModalHeader className="flex flex-col gap-1">
                上传数据文件
              </ModalHeader>
              <ModalBody>
                <DataUploader
                  onDataLoad={handleDataUpload}
                  onCancel={onClose}
                />
              </ModalBody>
            </ModalContent>
          )}
        </ModalContent>
      </Modal>
    </Spinner>
  );
}
