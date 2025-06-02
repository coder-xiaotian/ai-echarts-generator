"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Textarea,
  Select,
  SelectItem,
  Divider,
  Chip,
  Progress,
  Badge,
  Alert,
  Link,
  ScrollShadow,
} from "@heroui/react";
import {
  Upload,
  Sparkles,
  Download,
  RefreshCw,
  Brain,
  BarChart3,
  Wifi,
  WifiOff,
  Settings,
  MessageSquare,
  RotateCcw,
} from "lucide-react";
import ChartPreview from "@/components/ChartPreview";
import DataUploader from "@/components/DataUploader";
import { generateChartWithAI } from "@/lib/ai-chart-engine";

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [data, setData] = useState(null);
  const [description, setDescription] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [chartResult, setChartResult] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);

  // 多轮对话相关状态
  const [conversationHistory, setConversationHistory] = useState([]);
  const [isFollowUp, setIsFollowUp] = useState(false);

  const handleGenerate = async () => {
    // 检查登录状态
    if (status === "unauthenticated") {
      setError("请先登录后再使用AI图表生成功能");
      return;
    }

    if (!data || !description.trim()) {
      setError("请上传数据并描述您需要的图表");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setProgress(0);

    try {
      // 模拟进度更新
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + Math.random() * 20, 85));
      }, 300);

      // 传入对话历史进行多轮对话
      const result = await generateChartWithAI(
        data,
        description,
        conversationHistory
      );

      clearInterval(progressInterval);
      setProgress(100);

      setTimeout(() => {
        // 更新对话历史
        const newMessage = {
          id: Date.now(),
          user: description,
          ai: result.insights?.reasoning || "已生成图表",
          chartType: result.insights?.chartType || "未知",
          timestamp: new Date().toLocaleTimeString(),
        };

        setConversationHistory((prev) => [...prev, newMessage]);
        setChartResult(result);
        setProgress(0);
        setDescription(""); // 清空输入框
        setIsFollowUp(true); // 标记为后续对话
      }, 500);
    } catch (err) {
      setError(err.message || "AI图表生成失败，请检查数据格式或重试");
      console.error("Chart generation error:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleResetConversation = () => {
    setConversationHistory([]);
    setChartResult(null);
    setIsFollowUp(false);
    setDescription("");
    setError(null);
  };

  const getSamplePrompts = () => {
    if (!isFollowUp) {
      return [
        "展示销售额的变化趋势，突出近期的增长态势",
        "分析各产品类别的市场份额分布，用鲜明色彩区分",
        "探索用户活跃度与留存率之间的关系",
        "对比每月收入和利润的变化情况",
      ];
    } else {
      return [
        "改为饼图显示，突出占比关系",
        "调整颜色为蓝色系渐变",
        "添加数据标签显示具体数值",
        "改为面积图强调趋势变化",
        "简化图表，只显示主要数据",
      ];
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-purple-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center items-center gap-3 mb-4">
            <Brain className="w-10 h-10 text-blue-600" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              AI ECharts 智能图表生成器
            </h1>
          </div>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto mb-6">
            使用先进的AI技术分析您的数据，自动生成专业美观的可视化图表
          </p>

          {/* 用户状态信息 */}
          {status === "loading" ? (
            <div className="mb-6">
              <p className="text-sm text-gray-500">检查登录状态...</p>
            </div>
          ) : status === "authenticated" ? (
            <div className="mb-6 space-y-2">
              <p className="text-sm text-green-600">
                👋 欢迎，{session.user.name || session.user.email}！
              </p>
              <div className="flex justify-center gap-2">
                <Button
                  size="sm"
                  variant="flat"
                  onPress={() => router.push("/dashboard")}
                >
                  仪表板
                </Button>
                <Button
                  size="sm"
                  variant="flat"
                  color="secondary"
                  onPress={() => router.push("/api/auth/signout")}
                >
                  退出登录
                </Button>
              </div>
            </div>
          ) : (
            <div className="mb-6 space-y-2">
              <p className="text-sm text-amber-600">
                💡 登录后可保存图表、查看历史记录并享受更多功能
              </p>
              <div className="flex justify-center gap-2">
                <Button
                  size="sm"
                  color="primary"
                  onPress={() => router.push("/auth/signin")}
                >
                  登录
                </Button>
                <Button
                  size="sm"
                  variant="flat"
                  onPress={() => router.push("/auth/signup")}
                >
                  注册
                </Button>
              </div>
            </div>
          )}

          <div className="flex justify-center gap-2 flex-wrap">
            <Chip
              color="primary"
              variant="flat"
              startContent={<Brain className="w-4 h-4" />}
            >
              AI 智能选择
            </Chip>
            <Chip
              color="secondary"
              variant="flat"
              startContent={<MessageSquare className="w-4 h-4" />}
            >
              多轮对话
            </Chip>
            <Chip
              color="success"
              variant="flat"
              startContent={<Sparkles className="w-4 h-4" />}
            >
              即时预览
            </Chip>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 左侧控制面板 */}
          <div className="space-y-6">
            {/* 数据上传区域 */}
            <Card>
              <CardHeader className="flex gap-3">
                <Upload className="w-5 h-5" />
                <div className="flex flex-col">
                  <p className="text-md font-semibold">数据上传</p>
                  <p className="text-small text-default-500">
                    支持 CSV, Excel, JSON 格式
                  </p>
                </div>
              </CardHeader>
              <Divider />
              <CardBody>
                <DataUploader onDataLoad={setData} />
                {data && (
                  <div className="mt-4 p-3 bg-success-50 dark:bg-success-900/20 rounded-lg">
                    <p className="text-sm text-success-600 dark:text-success-400">
                      ✅ 数据已加载：{data.length} 行 x{" "}
                      {Object.keys(data[0] || {}).length} 列
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {Object.keys(data[0] || {})
                        .slice(0, 5)
                        .map((key) => (
                          <Badge key={key} variant="flat" size="sm">
                            {key}
                          </Badge>
                        ))}
                      {Object.keys(data[0] || {}).length > 5 && (
                        <Badge variant="flat" size="sm">
                          +{Object.keys(data[0] || {}).length - 5}
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>

            {/* 对话历史区域 */}
            {conversationHistory.length > 0 && (
              <Card>
                <CardHeader className="flex gap-3">
                  <MessageSquare className="w-5 h-5" />
                  <div className="flex flex-col flex-1">
                    <p className="text-md font-semibold">对话历史</p>
                    <p className="text-small text-default-500">
                      与AI的交互记录
                    </p>
                  </div>
                  <Button
                    color="danger"
                    variant="light"
                    size="sm"
                    startContent={<RotateCcw className="w-4 h-4" />}
                    onPress={handleResetConversation}
                  >
                    重新开始
                  </Button>
                </CardHeader>
                <Divider />
                <CardBody>
                  <ScrollShadow className="max-h-48 space-y-3">
                    {conversationHistory.map((msg) => (
                      <div key={msg.id} className="space-y-2">
                        <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs text-primary-600 dark:text-primary-400">
                              👤 用户 {msg.timestamp}
                            </span>
                          </div>
                          <p className="text-sm">{msg.user}</p>
                        </div>
                        <div className="p-3 bg-secondary-50 dark:bg-secondary-900/20 rounded-lg">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs text-secondary-600 dark:text-secondary-400">
                              🤖 AI助手
                            </span>
                            <Chip size="sm" variant="flat" color="secondary">
                              {msg.chartType}
                            </Chip>
                          </div>
                          <p className="text-sm">{msg.ai}</p>
                        </div>
                      </div>
                    ))}
                  </ScrollShadow>
                </CardBody>
              </Card>
            )}

            {/* AI 智能图表生成区域 */}
            <Card>
              <CardHeader className="flex gap-3">
                <Sparkles className="w-5 h-5" />
                <div className="flex flex-col">
                  <p className="text-md font-semibold">
                    {isFollowUp ? "继续对话" : "AI 智能图表生成"}
                  </p>
                  <p className="text-small text-default-500">
                    {isFollowUp
                      ? "基于当前图表进行进一步调整"
                      : "描述需求，AI 自动选择最适合的图表类型"}
                  </p>
                </div>
              </CardHeader>
              <Divider />
              <CardBody className="space-y-4">
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isFollowUp
                      ? "基于当前图表，您希望做什么调整？例如：改变图表类型、调整颜色、添加标签等..."
                      : "例如：创建一个显示销售额趋势的折线图，横轴是月份，纵轴是销售金额，要突出显示增长趋势，使用蓝色渐变样式..."
                  }
                  minRows={4}
                  maxRows={8}
                  variant="bordered"
                />

                {/* 示例提示 */}
                <div className="space-y-2">
                  <p className="text-xs text-gray-500">
                    💡{" "}
                    {isFollowUp
                      ? "继续优化当前图表："
                      : "AI 会根据您的描述自动选择最佳图表类型："}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {getSamplePrompts().map((prompt, index) => (
                      <Chip
                        key={index}
                        size="sm"
                        variant="flat"
                        className="cursor-pointer hover:bg-primary-100 text-xs"
                        onClick={() => setDescription(prompt)}
                      >
                        {prompt.slice(0, 20)}...
                      </Chip>
                    ))}
                  </div>
                </div>

                <Button
                  color="primary"
                  size="lg"
                  className="w-full"
                  isLoading={isGenerating}
                  loadingText="AI 正在智能分析..."
                  startContent={!isGenerating && <Brain className="w-4 h-4" />}
                  onPress={handleGenerate}
                  isDisabled={!data || !description.trim()}
                >
                  {isGenerating
                    ? "AI 正在智能分析..."
                    : isFollowUp
                    ? "🔄 继续优化图表"
                    : "🤖 AI 智能生成图表"}
                </Button>

                {isGenerating && (
                  <div className="space-y-2">
                    <Progress
                      value={progress}
                      className="w-full"
                      color="primary"
                      formatOptions={{ style: "percent" }}
                      showValueLabel={true}
                    />
                    <p className="text-xs text-center text-gray-500">
                      {progress < 30
                        ? "正在分析数据结构..."
                        : progress < 60
                        ? "AI 正在智能选择图表..."
                        : progress < 85
                        ? "生成最佳图表配置..."
                        : "最后润色..."}
                    </p>
                  </div>
                )}

                {error && (
                  <div className="p-3 bg-danger-50 dark:bg-danger-900/20 rounded-lg">
                    <p className="text-sm text-danger-600 dark:text-danger-400">
                      ❌ {error}
                    </p>
                  </div>
                )}
              </CardBody>
            </Card>

            {/* AI 洞察面板 */}
            {chartResult?.insights && (
              <Card>
                <CardHeader className="flex gap-3">
                  <Brain className="w-5 h-5 text-purple-600" />
                  <div className="flex flex-col">
                    <p className="text-md font-semibold">AI 数据洞察</p>
                    <p className="text-small text-default-500">
                      AI 分析结果和建议
                    </p>
                  </div>
                </CardHeader>
                <Divider />
                <CardBody className="space-y-3">
                  <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                    <p className="text-sm font-medium text-purple-700 dark:text-purple-300 mb-1">
                      🤖 AI 智能推荐
                    </p>
                    <p className="text-sm text-purple-600 dark:text-purple-400">
                      {chartResult.insights.chartType} -{" "}
                      {chartResult.insights.reasoning}
                    </p>
                  </div>

                  {chartResult.insights.goals && (
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <p className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-1">
                        🎯 可视化目标
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {chartResult.insights.goals.map((goal, index) => (
                          <Chip
                            key={index}
                            size="sm"
                            variant="flat"
                            color="primary"
                          >
                            {goal}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  )}

                  {chartResult.insights.interactivity && (
                    <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <p className="text-sm font-medium text-green-700 dark:text-green-300 mb-1">
                        ⚡ 交互功能
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {chartResult.insights.interactivity.map(
                          (feature, index) => (
                            <Chip
                              key={index}
                              size="sm"
                              variant="flat"
                              color="success"
                            >
                              {feature}
                            </Chip>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </CardBody>
              </Card>
            )}
          </div>

          {/* 右侧预览区域 */}
          <div className="space-y-6">
            <Card className="h-full">
              <CardHeader className="flex gap-3">
                <div className="flex flex-col flex-1">
                  <p className="text-md font-semibold">智能图表预览</p>
                  <p className="text-small text-default-500">
                    AI 生成的专业图表
                  </p>
                </div>
                {chartResult && (
                  <Button
                    color="secondary"
                    variant="flat"
                    size="sm"
                    startContent={<Download className="w-4 h-4" />}
                  >
                    导出图表
                  </Button>
                )}
              </CardHeader>
              <Divider />
              <CardBody className="p-6">
                {isGenerating && (
                  <div className="flex flex-col items-center justify-center h-96 space-y-4">
                    <Brain className="w-12 h-12 animate-pulse text-blue-600" />
                    <RefreshCw className="w-8 h-8 animate-spin text-primary" />
                    <p className="text-lg font-medium">AI 正在分析您的数据</p>
                    <div className="text-center space-y-1">
                      <p className="text-sm text-gray-500">
                        {progress < 30
                          ? "🔍 分析数据特征"
                          : progress < 60
                          ? "🤖 AI 智能选择图表"
                          : progress < 85
                          ? "🎨 生成最佳配置"
                          : "✨ 优化视觉效果"}
                      </p>
                    </div>
                  </div>
                )}

                {!isGenerating && !chartResult && (
                  <div className="flex flex-col items-center justify-center h-96 space-y-4 text-gray-400">
                    <Brain className="w-16 h-16" />
                    <div className="text-center">
                      <p className="text-lg font-medium mb-2">
                        准备就绪，等待您的数据
                      </p>
                      <p className="text-sm">
                        上传数据并描述需求，让AI为您创造完美图表
                      </p>
                    </div>
                  </div>
                )}

                {!isGenerating && chartResult && (
                  <ChartPreview
                    option={chartResult.option}
                    analysis={chartResult.analysis}
                  />
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
