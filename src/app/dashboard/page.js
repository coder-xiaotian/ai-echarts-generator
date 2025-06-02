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
  Input,
  Select,
  SelectItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@heroui/react";
import {
  BarChart3,
  Calendar,
  Crown,
  Eye,
  Search,
  Share2,
  Trash2,
  TrendingUp,
  User,
  Zap,
  CreditCard,
  Settings,
} from "lucide-react";

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [charts, setCharts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [usageStats, setUsageStats] = useState(null);

  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedChart, setSelectedChart] = useState(null);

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

      // 获取图表列表
      const chartsRes = await fetch("/api/charts");
      if (chartsRes.ok) {
        const chartsData = await chartsRes.json();
        setCharts(chartsData.charts);
      }

      // 获取使用统计
      setUsageStats({
        current: session?.user?.usageCount || 0,
        limit: session?.user?.subscription?.monthlyLimit || 5,
        plan: session?.user?.subscription?.plan || "FREE",
      });
    } catch (error) {
      console.error("获取仪表板数据失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteChart = async (chartId) => {
    if (!confirm("确定要删除这个图表吗？")) return;

    try {
      const res = await fetch(`/api/charts/${chartId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setCharts(charts.filter((chart) => chart.id !== chartId));
      }
    } catch (error) {
      console.error("删除图表失败:", error);
    }
  };

  const handleShareChart = async (chart) => {
    setSelectedChart(chart);
    onOpen();
  };

  const toggleChartVisibility = async (chartId, isPublic) => {
    try {
      const res = await fetch("/api/charts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chartId, isPublic }),
      });

      if (res.ok) {
        fetchDashboardData();
      }
    } catch (error) {
      console.error("更新分享设置失败:", error);
    }
  };

  const filteredCharts = charts.filter((chart) => {
    const matchesSearch =
      chart.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chart.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      !selectedCategory || chart.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = [
    ...new Set(charts.map((chart) => chart.category).filter(Boolean)),
  ];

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
                <p className="text-small text-default-500">图表生成次数</p>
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

          {/* 图表总数 */}
          <Card>
            <CardHeader className="flex gap-3">
              <BarChart3 className="w-5 h-5 text-green-600" />
              <div className="flex flex-col">
                <p className="text-md font-semibold">我的图表</p>
                <p className="text-small text-default-500">已创建的图表数量</p>
              </div>
            </CardHeader>
            <CardBody>
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold text-green-600">
                  {charts.length}
                </span>
                <TrendingUp className="w-8 h-8 text-green-600" />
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

        {/* 图表管理 */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center w-full">
              <h2 className="text-xl font-semibold">我的图表</h2>
              <Button
                color="primary"
                onPress={() => router.push("/")}
                startContent={<BarChart3 className="w-4 h-4" />}
              >
                创建新图表
              </Button>
            </div>
          </CardHeader>
          <CardBody>
            {/* 筛选和搜索 */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="搜索图表标题或描述..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                startContent={<Search className="w-4 h-4" />}
                className="flex-1"
              />
              <Select
                placeholder="选择分类"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-48"
              >
                <SelectItem key="" value="">
                  全部分类
                </SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </Select>
            </div>

            {/* 图表表格 */}
            <Table aria-label="图表列表">
              <TableHeader>
                <TableColumn>标题</TableColumn>
                <TableColumn>类型</TableColumn>
                <TableColumn>状态</TableColumn>
                <TableColumn>浏览量</TableColumn>
                <TableColumn>创建时间</TableColumn>
                <TableColumn>操作</TableColumn>
              </TableHeader>
              <TableBody>
                {filteredCharts.map((chart) => (
                  <TableRow key={chart.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{chart.title}</p>
                        <p className="text-sm text-gray-500 truncate max-w-xs">
                          {chart.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Chip size="sm" variant="flat" color="primary">
                        {chart.chartType}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="sm"
                        variant="flat"
                        color={chart.isPublic ? "success" : "default"}
                      >
                        {chart.isPublic ? "公开" : "私有"}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Eye className="w-4 h-4 text-gray-400" />
                        {chart.viewCount}
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(chart.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="light"
                          onPress={() => handleShareChart(chart)}
                        >
                          <Share2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="light"
                          color="danger"
                          onPress={() => handleDeleteChart(chart.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {filteredCharts.length === 0 && (
              <div className="text-center py-12">
                <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">
                  {searchTerm || selectedCategory
                    ? "没有找到匹配的图表"
                    : "还没有创建任何图表"}
                </p>
                <Button color="primary" onPress={() => router.push("/")}>
                  创建第一个图表
                </Button>
              </div>
            )}
          </CardBody>
        </Card>

        {/* 分享模态框 */}
        <Modal isOpen={isOpen} onClose={onClose}>
          <ModalContent>
            <ModalHeader>分享图表</ModalHeader>
            <ModalBody>
              <p className="mb-4">设置图表的分享权限：</p>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">公开分享</p>
                    <p className="text-sm text-gray-500">
                      任何人都可以通过链接查看此图表
                    </p>
                  </div>
                  <Button
                    size="sm"
                    color={selectedChart?.isPublic ? "danger" : "primary"}
                    onPress={() => {
                      if (selectedChart) {
                        toggleChartVisibility(
                          selectedChart.id,
                          !selectedChart.isPublic
                        );
                        onClose();
                      }
                    }}
                  >
                    {selectedChart?.isPublic ? "设为私有" : "设为公开"}
                  </Button>
                </div>
                {selectedChart?.isPublic && selectedChart?.shareToken && (
                  <div className="p-3 bg-gray-100 rounded-lg">
                    <p className="text-sm font-medium mb-2">分享链接：</p>
                    <Input
                      value={`${window.location.origin}/share/${selectedChart.shareToken}`}
                      readOnly
                      endContent={
                        <Button
                          size="sm"
                          variant="light"
                          onPress={() => {
                            navigator.clipboard.writeText(
                              `${window.location.origin}/share/${selectedChart.shareToken}`
                            );
                          }}
                        >
                          复制
                        </Button>
                      }
                    />
                  </div>
                )}
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="light" onPress={onClose}>
                关闭
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </div>
    </div>
  );
}
