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
import ClientToolForm from "./ClientToolForm";
import DataUploader from "./DataUploader";
import MarkdownRenderer from "./MarkdownRenderer";
import Spinner from "@/app/_ui/spinner";
import useQuery from "@/app/_hooks/useQuery";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import classNames from "classnames";

// 判断 part 是否为 tool 类型（typed tool 或 dynamic-tool）
function isToolPart(part) {
  return part.type === "dynamic-tool" || part.type.startsWith("tool-");
}

// 获取 tool 名称
function getToolName(part) {
  if (part.type === "dynamic-tool") return part.toolName;
  // typed tool: type 为 "tool-{name}"
  return part.type.slice(5);
}

// 判断 tool 是否已完成（SDK v6 状态名）
function isToolDone(part) {
  return part.state === "output-available" || part.state === "output-error";
}

export default function DataChatInterface() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showDataUploader, setShowDataUploader] = useState(false);
  const [input, setInput] = useState("");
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

  const chatApiUrl =
    "/api/conversations" + (currentSessionId ? `/${currentSessionId}` : "");

  const {
    messages,
    setMessages,
    sendMessage,
    addToolOutput,
    error,
    status,
    id,
  } = useChat({
    ...(currentSessionId ? { id: currentSessionId } : {}),
    transport: new DefaultChatTransport({ api: chatApiUrl }),
    // 客户端工具提交后自动发送新请求继续对话
    sendAutomaticallyWhen: ({ messages }) => {
      const lastMsg = messages[messages.length - 1];
      if (!lastMsg || lastMsg.role !== "assistant") return false;
      return lastMsg.parts?.some(
        (part) =>
          isToolPart(part) &&
          getToolName(part) === "askUserInput" &&
          part.state === "output-available"
      );
    },
    onFinish: ({ messages: finishedMessages }) => {
      // 如果有未完成的客户端工具调用，不清空消息，等用户填写表单
      const hasPendingClientTool = finishedMessages.some((msg) =>
        msg.parts?.some(
          (part) =>
            isToolPart(part) &&
            getToolName(part) === "askUserInput" &&
            !isToolDone(part)
        )
      );
      if (hasPendingClientTool) return;

      if (!currentSessionId) {
        setSessionData((prev) => {
          newSessionData.current = {
            ...prev,
            id,
            messages: [...prev.messages, ...finishedMessages],
          };
          return newSessionData.current;
        });
        setMessages([]);
        router.replace(`/chats?session=${id}`);
        return;
      }
      setSessionData((prev) => ({
        ...prev,
        messages: [...prev.messages, ...finishedMessages],
      }));
      setMessages([]);
    },
    onError: (e) => {
      console.error("err: ", e);
    },
  });
  const isConversationLoading = useMemo(() => {
    return status === "submitted" || status === "streaming";
  }, [status]);

  function handleConversationSubmit(e) {
    e?.preventDefault?.();
    if (!input.trim() || !sessionData.data) return;
    const text = input;
    setInput("");
    sendMessage(
      { text },
      !currentSessionId
        ? {
            body: {
              dataInfo: {
                name: "data",
                data: sessionData.data,
              },
            },
          }
        : undefined
    ).catch((err) => console.error("sendMessage error:", err));
  }

  function handleInputChange(e) {
    setInput(e.target.value);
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
              text: "\u{1F44B} \u4F60\u597D\uFF01\u6211\u662F\u4F60\u7684\u6570\u636E\u5206\u6790\u52A9\u624B\u3002\u4E0A\u4F20\u6570\u636E\u540E\uFF0C\u4F60\u53EF\u4EE5\u7528\u81EA\u7136\u8BED\u8A00\u548C\u6211\u5BF9\u8BDD\uFF0C\u6211\u4F1A\u5E2E\u4F60\u5206\u6790\u6570\u636E\u5E76\u751F\u6210\u53EF\u89C6\u5316\u56FE\u8868\u3002",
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
    "\u5E2E\u6211\u5206\u6790\u4E00\u4E0B\u6570\u636E\u7684\u6574\u4F53\u8D8B\u52BF",
    "\u751F\u6210\u4E00\u4E2A\u9500\u552E\u5BF9\u6BD4\u7684\u67F1\u72B6\u56FE",
    "\u6570\u636E\u4E2D\u54EA\u4E2A\u6307\u6807\u53D8\u5316\u6700\u5927\uFF1F",
    "\u521B\u5EFA\u4E00\u4E2A\u663E\u793A\u5360\u6BD4\u7684\u997C\u56FE",
    "\u5206\u6790\u5404\u7C7B\u522B\u4E4B\u95F4\u7684\u76F8\u5173\u6027",
  ];
  console.log("mm: ", displayMessages, "useChat messages:", messages, "status:", status, "error:", error);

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
                    ?.filter(
                      (part, index) =>
                        part.type !== "step-start" ||
                        index === message.parts.length - 1
                    )
                    .map((part, index) => {
                      const isTool = isToolPart(part);
                      const toolName = isTool ? getToolName(part) : null;
                      const isInProgress = isTool && !isToolDone(part);
                      const isChart = toolName === "generateChartOptions";
                      const isClientTool = toolName === "askUserInput";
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
                            {/* 客户端工具 */}
                            {isTool && isClientTool && part.state === "input-streaming" && (
                              <div className="flex justify-center items-center space-x-2">
                                <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                <span className="font-medium text-sm bg-gradient-to-r from-blue-200 via-purple-600 to-blue-700 bg-[length:200%_100%] bg-clip-text text-transparent animate-[gradient_2s_ease-in-out_infinite]">
                                  准备表单中...
                                </span>
                              </div>
                            )}
                            {isTool && isClientTool && part.state === "input-available" && (
                              <ClientToolForm
                                args={part.input}
                                onSubmit={(formData) => {
                                  addToolOutput({
                                    tool: "askUserInput",
                                    toolCallId: part.toolCallId,
                                    output: formData,
                                  });
                                }}
                              />
                            )}
                            {isTool && !isChart && !isClientTool && (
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
                                    {toolName || "执行工具"}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {isInProgress ? "调用中..." : "已完成"}
                                  </span>
                                </div>
                              )}
                            {isTool &&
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
                                    {"生成图表中..."}
                                  </span>
                                </div>
                              ) : (
                                <ChartPreview
                                  option={part.output}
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
          <p className="text-sm text-gray-600 mb-2">{"\u{1F4A1} \u8BD5\u8BD5\u8FD9\u4E9B\u95EE\u9898\uFF1A"}</p>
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
          {!sessionData.data && (
            <Button
              color="secondary"
              variant="flat"
              startContent={<Upload className="w-4 h-4" />}
              onPress={() => setShowDataUploader(true)}
              size="sm"
            >
              {"\u4E0A\u4F20\u6570\u636E"}
            </Button>
          )}

          <Input
            value={input}
            onChange={handleInputChange}
            onKeyUp={input.trim() ? handleKeyPress : undefined}
            placeholder={
              sessionData.data
                ? "\u548C\u6570\u636E\u5BF9\u8BDD\uFF0C\u95EE\u6211\u4EFB\u4F55\u95EE\u9898..."
                : "\u8BF7\u5148\u4E0A\u4F20\u6570\u636E\u6587\u4EF6"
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
              {"\u6570\u636E\u5DF2\u52A0\u8F7D"}: {sessionData.data.length - 1} {"\u884C"} {"\u00D7"}{" "}
              {sessionData.data[0].length} {"\u5217"}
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
                {"\u4E0A\u4F20\u6570\u636E\u6587\u4EF6"}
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
