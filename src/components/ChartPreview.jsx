"use client";

import { useRef, useEffect } from "react";
import * as echarts from "echarts";
import { Chip, Divider } from "@heroui/react";
import { TrendingUp, Database, Palette, Zap } from "lucide-react";

export default function ChartPreview({ option, analysis }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (chartRef.current && option) {
      // 销毁现有实例
      if (chartInstance.current) {
        chartInstance.current.dispose();
      }

      // 创建新的图表实例
      chartInstance.current = echarts.init(chartRef.current, "light", {
        renderer: "canvas",
        useDirtyRect: false,
      });

      // 设置图表选项
      chartInstance.current.setOption(option, true);

      // 响应式处理
      const handleResize = () => {
        if (chartInstance.current) {
          chartInstance.current.resize();
        }
      };

      window.addEventListener("resize", handleResize);

      return () => {
        window.removeEventListener("resize", handleResize);
        if (chartInstance.current) {
          chartInstance.current.dispose();
        }
      };
    }
  }, [option]);

  if (!option) {
    return (
      <div className="w-full h-96 flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg">
        <p className="text-gray-500 dark:text-gray-400">暂无图表数据</p>
      </div>
    );
  }

  const getChartTypeInfo = (type) => {
    const types = {
      bar: { name: "柱状图", icon: "📊", color: "primary" },
      line: { name: "折线图", icon: "📈", color: "secondary" },
      pie: { name: "饼图", icon: "🥧", color: "warning" },
      scatter: { name: "散点图", icon: "⭐", color: "success" },
      area: { name: "面积图", icon: "🏔️", color: "default" },
    };
    return types[type] || { name: type, icon: "📊", color: "default" };
  };

  const chartType = option.series?.[0]?.type || "unknown";
  const chartInfo = getChartTypeInfo(chartType);

  return (
    <div className="w-full space-y-4">
      {/* 图表容器 */}
      <div
        ref={chartRef}
        className="w-full h-96 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700"
        style={{ minHeight: "400px" }}
      />

      <Divider />

      {/* 图表信息面板 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 基本信息 */}
        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-sm">图表信息</h3>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-300">类型</span>
              <Chip size="sm" color={chartInfo.color} variant="flat">
                {chartInfo.icon} {chartInfo.name}
              </Chip>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-300">数据系列</span>
              <span className="font-medium">
                {option.series?.length || 0} 个
              </span>
            </div>
            {option.title?.text && (
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">标题</span>
                <span className="font-medium text-xs max-w-24 truncate">
                  {option.title.text}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 数据分析 */}
        {analysis && (
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <Database className="w-5 h-5 text-green-600" />
              <h3 className="font-semibold text-sm">数据分析</h3>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">
                  数据行数
                </span>
                <span className="font-medium">{analysis.rowCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">数值列</span>
                <span className="font-medium">
                  {analysis.numericColumns?.length || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">文本列</span>
                <span className="font-medium">
                  {analysis.textColumns?.length || 0}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 字段映射 */}
      {analysis && (
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <Palette className="w-5 h-5 text-purple-600" />
            <h3 className="font-semibold text-sm">字段映射</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            {option.xAxis && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">
                  X轴字段：
                </span>
                <Chip size="sm" variant="flat" color="primary" className="ml-2">
                  {option.xAxis.name || "未设置"}
                </Chip>
              </div>
            )}
            {option.yAxis && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">
                  Y轴字段：
                </span>
                <Chip
                  size="sm"
                  variant="flat"
                  color="secondary"
                  className="ml-2"
                >
                  {option.yAxis.name || "未设置"}
                </Chip>
              </div>
            )}
          </div>

          {/* 数据系列详情 */}
          {option.series && option.series.length > 0 && (
            <div className="mt-3">
              <span className="text-gray-600 dark:text-gray-300 text-sm">
                数据系列：
              </span>
              <div className="flex flex-wrap gap-1 mt-1">
                {option.series.map((series, index) => (
                  <Chip key={index} size="sm" variant="flat" color="success">
                    {series.name || `系列 ${index + 1}`}
                  </Chip>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 功能特性 */}
      <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-5 h-5 text-orange-600" />
          <h3 className="font-semibold text-sm">图表特性</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {option.animation && (
            <Chip size="sm" variant="flat" color="warning">
              ✨ 动画效果
            </Chip>
          )}
          {option.tooltip && (
            <Chip size="sm" variant="flat" color="primary">
              💬 交互提示
            </Chip>
          )}
          {option.legend && (
            <Chip size="sm" variant="flat" color="secondary">
              🏷️ 图例显示
            </Chip>
          )}
          {option.grid && (
            <Chip size="sm" variant="flat" color="success">
              📏 网格布局
            </Chip>
          )}
          {chartType === "line" && option.series?.[0]?.smooth && (
            <Chip size="sm" variant="flat" color="default">
              🌊 平滑曲线
            </Chip>
          )}
          {chartType === "line" && option.series?.[0]?.areaStyle && (
            <Chip size="sm" variant="flat" color="default">
              🏔️ 面积填充
            </Chip>
          )}
        </div>
      </div>

      {/* 使用提示 */}
      <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
        <p className="text-sm text-yellow-800 dark:text-yellow-200">
          💡 <strong>使用提示：</strong>
          鼠标悬停查看数据详情，点击图例可以切换数据系列显示。
          图表支持缩放和平移操作。
        </p>
      </div>
    </div>
  );
}
