"use client";

import React, { useRef, useEffect } from "react";
import * as echarts from "echarts";

export default function ChartPreview({ option }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    chartInstance.current = echarts.init(chartRef.current);
    chartInstance.current.setOption(option, true);
    const handleResize = () => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chartInstance.current.dispose();
    };
  }, []);

  if (!option) {
    return (
      <div className="w-full h-96 flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg">
        <p className="text-gray-500 dark:text-gray-400">暂无图表数据</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {/* 图表容器 */}
      <div
        ref={chartRef}
        className="w-full h-96 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700"
        style={{ minHeight: "400px" }}
      />
    </div>
  );
}
