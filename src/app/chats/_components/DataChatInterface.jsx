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
import { Send, BarChart3, Brain, Upload, Zap, User } from "lucide-react";
import ChartPreview from "./ChartPreview";
import DataUploader from "./DataUploader";
import MarkdownRenderer from "./MarkdownRenderer";
import Spinner from "@/app/_ui/spinner";
import useQuery from "@/app/_hooks/useQuery";
import { useChat } from "@ai-sdk/react";
import classNames from "classnames";

export default function DataChatInterface() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showDataUploader, setShowDataUploader] = useState(false);
  const messagesEndRef = useRef(null);
  // 从URL获取当前会话ID
  const currentSessionId = searchParams.get("session");
  const newSessionData = useRef(null);
  useEffect(() => {
    if (!currentSessionId || currentSessionId === newSessionData.current?.id) {
      return;
    }
    newSessionData.current = null;
  }, [currentSessionId]);
  const {
    data: sessionData,
    isLoading: isSessionLoading,
    setData: setSessionData,
  } = useQuery(`/conversations/${currentSessionId}`, {
    initialData: newSessionData.current || initData(),
    enabled: () => {
      return !!currentSessionId && !newSessionData.current;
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
        newSessionData.current = true;
        setMessages((prevMsgs) => {
          setSessionData((prev) => {
            newSessionData.current = {
              ...prev,
              id,
              messages: [...prev.messages, ...prevMsgs],
            };
            return newSessionData.current;
          });
          return [];
        });
        console.log("id: ", id);
        router.replace(`/chats?session=${id}`);
        return;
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
    onError: (e) => {
      console.error("err: ", e);
    },
  });
  const isConversationLoading = useMemo(() => {
    return status === "submitted" || status === "streaming";
  }, [status]);
  function handleConversationSubmit(e) {
    handleSubmit(
      e,
      !currentSessionId
        ? {
            experimental_attachments: [
              {
                name: "data",
                contentType: "application/json",
                data: sessionData.data,
              },
            ],
          }
        : undefined
    );
  }
  const displayMessages = useMemo(() => {
    return [...sessionData.messages, ...messages];
  }, [sessionData?.messages, messages]);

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

  async function handleDataUpload(data) {
    // const id = await uploadData(data);
    setSessionData((prev) => {
      return {
        ...prev,
        dataId: id,
        data,
      };
    });
    setShowDataUploader(false);
  }

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleConversationSubmit(e);
    }
  };

  const getSampleQuestions = () => [
    "帮我分析一下数据的整体趋势",
    "生成一个销售对比的柱状图",
    "数据中哪个指标变化最大？",
    "创建一个显示占比的饼图",
    "分析各类别之间的相关性",
  ];
  console.log("mm: ", displayMessages);

  return (
    <Spinner isLoading={isSessionLoading} className="grow flex flex-col">
      {/* 聊天消息区域 */}
      <ScrollShadow className="grow p-4 space-y-4 overflow-y-auto">
        {!error &&
          displayMessages.map((message, index) => (
            <div
              key={message.id ?? index}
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
                    message.role === "assistant" ? (
                      <Brain className="w-4 h-4" />
                    ) : message.role === "user" ? (
                      <User className="w-4 h-4" />
                    ) : null
                  }
                  color={
                    message.role === "assistant"
                      ? "primary"
                      : message.role === "user"
                      ? "secondary"
                      : "default"
                  }
                  className="flex-shrink-0"
                />

                <div
                  className={`flex flex-col space-y-2 ${
                    message.role === "user" ? "items-end" : "items-start"
                  } max-w-full`}
                >
                  {message.parts
                    .filter(
                      (part, index) =>
                        part.type !== "step-start" ||
                        index === message.parts.length - 1
                    )
                    .map((part, index) => {
                      const isInProgress =
                        part.toolInvocation?.state !== "result";
                      const isChart =
                        part.toolInvocation?.toolName ===
                        "generateChartOptions";
                      return (
                        <Card key={index}>
                          <CardBody
                            className={classNames(
                              "space-y-2",
                              {
                                "w-4xl !p-0": !isInProgress && isChart,
                              },
                              message.role === "user"
                                ? "bg-primary-500"
                                : "bg-default-50"
                            )}
                          >
                            {part.type === "reasoning" && (
                              <div className="text-sm text-gray-500">
                                {part.reasoning}
                              </div>
                            )}
                            {part.type === "text" && (
                              <MarkdownRenderer
                                key={index}
                                content={part.text}
                                role={message.role}
                              />
                            )}
                            {part.type === "tool-invocation" &&
                              part.toolInvocation.toolName !==
                                "generateChartOptions" && (
                                <div
                                  key={index}
                                  className="flex justify-center items-center space-x-2"
                                >
                                  <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                  <span
                                    className={`text-blue-700 dark:text-blue-300 font-medium text-sm ${
                                      isInProgress
                                        ? "bg-gradient-to-r from-blue-200 via-purple-600 to-blue-700 bg-[length:200%_100%] bg-clip-text text-transparent animate-[gradient_2s_ease-in-out_infinite]"
                                        : ""
                                    }`}
                                  >
                                    {part.toolInvocation.toolName || "执行工具"}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {isInProgress ? "调用中..." : "已完成"}
                                  </span>
                                </div>
                              )}
                            {part.type === "tool-invocation" &&
                              isChart &&
                              (isInProgress ? (
                                <div
                                  key={index}
                                  className="flex justify-center items-center space-x-2"
                                >
                                  <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                  <span
                                    className="font-medium text-sm bg-gradient-to-r from-blue-200 
                                      via-purple-600 to-blue-700 bg-[length:200%_100%] bg-clip-text
                                      text-transparent animate-[gradient_2s_ease-in-out_infinite]"
                                  >
                                    生成图表中...
                                  </span>
                                </div>
                              ) : (
                                <ChartPreview
                                  option={part.toolInvocation.result}
                                />
                              ))}
                            {part.type === "step-start" && (
                              <div className="flex space-x-1 ">
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></div>
                                <div
                                  className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"
                                  style={{ animationDelay: "0.1s" }}
                                ></div>
                                <div
                                  className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"
                                  style={{ animationDelay: "0.2s" }}
                                ></div>
                              </div>
                            )}
                          </CardBody>
                        </Card>
                      );
                    })}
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
      {sessionData.data && sessionData.messages.length <= 2 && (
        <div className="p-4 border-t">
          <p className="text-sm text-gray-600 mb-2">💡 试试这些问题：</p>
          <div className="flex flex-wrap gap-2">
            {getSampleQuestions().map((question, index) => (
              <Chip
                key={index}
                size="sm"
                variant="flat"
                className="cursor-pointer hover:bg-primary-100"
                onClick={() =>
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
          {!sessionData.data && (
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
            onKeyUp={input.trim() && handleKeyPress}
            placeholder={
              sessionData.data
                ? "和数据对话，问我任何问题..."
                : "请先上传数据文件"
            }
            disabled={!sessionData.data || isConversationLoading}
            className="flex-1"
            size="sm"
          />

          <Button
            color="primary"
            isIconOnly
            onPress={handleConversationSubmit}
            isLoading={isConversationLoading}
            disabled={!input.trim() || !sessionData.data}
            size="sm"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>

        {sessionData.data && (
          <div className="mt-2 flex items-center gap-2">
            <Chip
              size="sm"
              color="success"
              variant="flat"
              startContent={<BarChart3 className="w-3 h-3" />}
            >
              数据已加载: {sessionData.data.length - 1} 行 ×{" "}
              {sessionData.data[0].length} 列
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
