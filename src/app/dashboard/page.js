"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Progress,
  Badge,
  Chip,
  Tab,
  Tabs,
} from "@heroui/react";
import {
  BarChart3,
  Crown,
  TrendingUp,
  Zap,
  MessageSquare,
  Calendar,
  Settings,
} from "lucide-react";

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [chatSessions, setChatSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usageStats, setUsageStats] = useState(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    } else if (status === "authenticated") {
      fetchDashboardData();
    }
  }, [status, router]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // 获取对话会话列表
      const sessionsRes = await fetch("/api/chat/sessions");
      if (sessionsRes.ok) {
        const sessionsData = await sessionsRes.json();
        setChatSessions(sessionsData.data || []);
      }

      // 获取用户统计信息
      const statsRes = await fetch("/api/user/stats");
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        if (statsData.success) {
          setUsageStats({
            current: statsData.data.subscription.current,
            limit: statsData.data.subscription.monthlyLimit,
            plan: statsData.data.subscription.plan,
            ...statsData.data.subscription,
          });
        }
      } else {
        // 如果统计API失败，使用session数据作为后备
        setUsageStats({
          current: session?.user?.usageCount || 0,
          limit: session?.user?.subscription?.monthlyLimit || 5,
          plan: session?.user?.subscription?.plan || "FREE",
        });
      }
    } catch (error) {
      console.error("获取仪表板数据失败:", error);
      // 使用session数据作为后备
      setUsageStats({
        current: session?.user?.usageCount || 0,
        limit: session?.user?.subscription?.monthlyLimit || 5,
        plan: session?.user?.subscription?.plan || "FREE",
      });
    } finally {
      setLoading(false);
    }
  };

  // 计算统计数据
  const stats = {
    totalSessions: chatSessions.length,
    sessionsWithCharts: chatSessions.filter((session) => session.hasCharts)
      .length,
    recentSessions: chatSessions.filter((session) => {
      const sessionDate = new Date(session.updatedAt);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return sessionDate > weekAgo;
    }).length,
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <BarChart3 className="w-12 h-12 animate-pulse text-blue-600 mx-auto mb-4" />
          <p className="text-lg">加载中...</p>
        </div>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-purple-900">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            仪表板
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            欢迎回来，{session.user.name || session.user.email}！
          </p>
        </div>

        {/* 概览卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* 使用统计 */}
          <Card>
            <CardHeader className="flex gap-3">
              <Zap className="w-5 h-5 text-blue-600" />
              <div className="flex flex-col">
                <p className="text-md font-semibold">本月使用情况</p>
                <p className="text-small text-default-500">AI分析次数</p>
              </div>
            </CardHeader>
            <CardBody>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    {usageStats?.current || 0} /{" "}
                    {usageStats?.limit === -1
                      ? "无限制"
                      : usageStats?.limit || 5}
                  </span>
                  <Badge
                    color={
                      usageStats?.current >= usageStats?.limit
                        ? "danger"
                        : "success"
                    }
                    variant="flat"
                  >
                    {usageStats?.plan || "FREE"}
                  </Badge>
                </div>
                {usageStats?.limit !== -1 && (
                  <Progress
                    value={(usageStats?.current / usageStats?.limit) * 100}
                    color={
                      usageStats?.current >= usageStats?.limit
                        ? "danger"
                        : "primary"
                    }
                    className="max-w-md"
                  />
                )}
              </div>
            </CardBody>
          </Card>

          {/* 对话会话统计 */}
          <Card>
            <CardHeader className="flex gap-3">
              <MessageSquare className="w-5 h-5 text-green-600" />
              <div className="flex flex-col">
                <p className="text-md font-semibold">对话会话</p>
                <p className="text-small text-default-500">总会话数量</p>
              </div>
            </CardHeader>
            <CardBody>
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold text-green-600">
                  {stats.totalSessions}
                </span>
                <TrendingUp className="w-8 h-8 text-green-600" />
              </div>
              <div className="mt-2 text-sm text-gray-600">
                包含图表: {stats.sessionsWithCharts} 个
              </div>
            </CardBody>
          </Card>

          {/* 订阅状态 */}
          <Card>
            <CardHeader className="flex gap-3">
              <Crown className="w-5 h-5 text-purple-600" />
              <div className="flex flex-col">
                <p className="text-md font-semibold">订阅计划</p>
                <p className="text-small text-default-500">当前订阅状态</p>
              </div>
            </CardHeader>
            <CardBody>
              <div className="flex justify-between items-center">
                <Chip
                  color={usageStats?.plan === "FREE" ? "default" : "primary"}
                  variant="flat"
                  startContent={
                    usageStats?.plan !== "FREE" && <Crown className="w-4 h-4" />
                  }
                >
                  {usageStats?.plan === "FREE"
                    ? "免费版"
                    : usageStats?.plan === "PRO"
                    ? "专业版"
                    : "企业版"}
                </Chip>
                {usageStats?.plan === "FREE" && (
                  <Button
                    size="sm"
                    color="primary"
                    variant="flat"
                    onPress={() => router.push("/pricing")}
                  >
                    升级
                  </Button>
                )}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* 快速操作 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">快速开始</h3>
            </CardHeader>
            <CardBody className="space-y-4">
              <Button
                color="primary"
                size="lg"
                className="w-full"
                startContent={<MessageSquare className="w-5 h-5" />}
                onPress={() => router.push("/chat")}
              >
                开始新的数据分析对话
              </Button>
              <Button
                variant="flat"
                size="lg"
                className="w-full"
                startContent={<Settings className="w-5 h-5" />}
                onPress={() => router.push("/settings")}
              >
                账户设置
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">最近活动</h3>
            </CardHeader>
            <CardBody>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">本周新会话</span>
                  <Badge color="primary" variant="flat">
                    {stats.recentSessions}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">生成图表会话</span>
                  <Badge color="success" variant="flat">
                    {stats.sessionsWithCharts}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">总使用次数</span>
                  <Badge color="secondary" variant="flat">
                    {usageStats?.current || 0}
                  </Badge>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* 最近的对话会话 */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold">最近的对话会话</h3>
          </CardHeader>
          <CardBody>
            {chatSessions.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-500 mb-2">
                  还没有对话会话
                </h3>
                <p className="text-gray-400 mb-4">
                  开始你的第一个数据分析对话吧！
                </p>
                <Button
                  color="primary"
                  onPress={() => router.push("/chat")}
                  startContent={<MessageSquare className="w-4 h-4" />}
                >
                  开始对话
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {chatSessions.slice(0, 5).map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                    onClick={() => router.push(`/chat?session=${session.id}`)}
                  >
                    <div className="flex items-center gap-3">
                      <MessageSquare className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="font-medium">{session.title}</p>
                        <p className="text-sm text-gray-500">
                          {session.lastMessage || "暂无消息"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {session.hasCharts && (
                        <Badge color="success" variant="flat" size="sm">
                          包含图表
                        </Badge>
                      )}
                      <span className="text-xs text-gray-400">
                        {new Date(session.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
                {chatSessions.length > 5 && (
                  <div className="text-center pt-4">
                    <Button
                      variant="flat"
                      size="sm"
                      onPress={() => router.push("/chat")}
                    >
                      查看所有会话
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
