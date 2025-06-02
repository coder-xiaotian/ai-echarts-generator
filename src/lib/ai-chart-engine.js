/**
 * 基于DeepSeek的AI图表生成引擎
 * 智能分析数据并生成专业图表配置
 */

class AIChartEngine {
  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_API_KEY;
    this.baseUrl = "https://api.deepseek.com";
    this.model = "deepseek-chat";
  }

  /**
   * 深度分析数据结构和特征
   */
  async analyzeDataWithAI(data, description, conversationHistory = []) {
    const basicAnalysis = this.getBasicDataAnalysis(data);

    const aiAnalysis = await this.callDeepSeek(
      basicAnalysis,
      description,
      "analysis",
      conversationHistory
    );
    return {
      ...basicAnalysis,
      aiInsights: aiAnalysis,
      recommendedChart: aiAnalysis.chartType,
      dataRelationships: aiAnalysis.relationships,
      visualizationGoals: aiAnalysis.goals,
    };
  }

  /**
   * 使用AI生成智能图表配置
   */
  async generateSmartChartConfig(
    data,
    analysis,
    description,
    chartType,
    conversationHistory = []
  ) {
    try {
      const aiConfig = await this.callDeepSeek(
        analysis,
        description,
        "config",
        chartType,
        conversationHistory
      );
      return this.enhanceConfigWithAI(
        aiConfig,
        data,
        analysis,
        description,
        chartType
      );
    } catch (error) {
      console.warn("AI配置生成失败，使用增强的基础配置:", error);
      return this.generateEnhancedConfig(
        data,
        analysis,
        description,
        chartType
      );
    }
  }

  /**
   * 调用DeepSeek API
   */
  async callDeepSeek(
    analysis,
    description,
    type,
    chartType = null,
    conversationHistory = []
  ) {
    const prompt = this.buildPrompt(
      analysis,
      description,
      type,
      chartType,
      conversationHistory
    );

    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: "system",
            content:
              "你是一个专业的数据可视化专家，擅长分析数据并推荐最适合的图表类型。请用中文回答，返回JSON格式的结果。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `DeepSeek API错误: ${response.status} ${response.statusText}`
      );
    }

    const result = await response.json();
    const content = result.choices[0]?.message?.content;

    if (!content) {
      throw new Error("DeepSeek返回内容为空");
    }

    // 解析JSON响应
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      } else {
        // 如果没有JSON，使用fallback
        return this.parsePlainTextResponse(content, type);
      }
    } catch (parseError) {
      console.warn("JSON解析失败，使用fallback:", parseError);
      return this.parsePlainTextResponse(content, type);
    }
  }

  /**
   * 构建DeepSeek提示词
   */
  buildPrompt(
    analysis,
    description,
    type,
    chartType = null,
    conversationHistory = []
  ) {
    // 构建对话历史上下文
    let historyContext = "";
    if (conversationHistory.length > 0) {
      historyContext = "\n对话历史:\n";
      conversationHistory.forEach((msg, index) => {
        historyContext += `${index + 1}. 用户: ${msg.user}\n`;
        historyContext += `   AI: ${msg.ai} (生成了${msg.chartType})\n`;
      });
      historyContext += "\n基于以上对话历史，请理解用户的新需求：\n";
    }

    if (type === "analysis") {
      return `
请分析以下数据并推荐最适合的图表类型：

数据基本信息：
- 总行数：${analysis.rowCount}
- 数值列：${analysis.numericColumns.join(", ")}
- 文本列：${analysis.textColumns.join(", ")}
- 日期列：${analysis.dateColumns.join(", ")}
- 分类列：${analysis.categoricalColumns.join(", ")}
${historyContext}
用户需求：${description}

请返回JSON格式的分析结果，包含以下字段：
{
  "chartType": "推荐的图表类型(line/bar/pie/scatter/area)",
  "reasoning": "推荐理由",
  "xAxis": "建议的X轴字段",
  "yAxis": "建议的Y轴字段", 
  "series": ["建议的数据系列"],
  "relationships": ["数据关系分析"],
  "goals": ["可视化目标"],
  "colorScheme": "颜色方案(blue/green/purple/gradient/colorful)",
  "interactivity": ["交互功能建议"]
}
`;
    } else if (type === "config") {
      return `
基于以下信息生成图表配置建议：

数据分析：${JSON.stringify(analysis, null, 2)}
图表类型：${chartType}
${historyContext}
用户描述：${description}

请返回JSON格式的配置建议：
{
  "title": "图表标题",
  "theme": "主题风格(business/minimal/tech/default)",
  "animation": true,
  "interactivity": ["交互功能"],
  "customizations": {
    "chartType": "${chartType}",
    "description": "${description}",
    "emphasis": "强调效果(normal/highlight/growth/decline)"
  }
}
`;
    }
  }

  /**
   * 解析纯文本响应为结构化数据
   */
  parsePlainTextResponse(content, type) {
    if (type === "analysis") {
      // 从文本中提取图表类型
      let chartType = "bar";
      if (content.includes("折线图") || content.includes("line"))
        chartType = "line";
      else if (content.includes("饼图") || content.includes("pie"))
        chartType = "pie";
      else if (content.includes("散点图") || content.includes("scatter"))
        chartType = "scatter";
      else if (content.includes("面积图") || content.includes("area"))
        chartType = "area";

      return {
        chartType,
        reasoning: content.substring(0, 200) + "...",
        xAxis: "默认X轴",
        yAxis: "默认Y轴",
        series: ["数据系列"],
        relationships: ["基于AI分析的数据关系"],
        goals: ["清晰展示数据"],
        colorScheme: "blue",
        interactivity: ["悬停提示", "图例切换"],
      };
    } else if (type === "config") {
      return {
        title: "AI生成图表",
        theme: "default",
        animation: true,
        interactivity: ["悬停提示"],
        customizations: {
          emphasis: "normal",
        },
      };
    }
  }

  /**
   * 分析数据关系
   */
  analyzeDataRelationships(analysis) {
    const relationships = [];

    if (analysis.numericColumns.length >= 2) {
      relationships.push("数值列之间可能存在相关性");
    }
    if (analysis.dateColumns.length > 0) {
      relationships.push("时间序列数据显示趋势变化");
    }
    if (analysis.categoricalColumns.length > 0) {
      relationships.push("分类数据适合对比分析");
    }

    return relationships.length > 0 ? relationships : ["数据结构相对简单"];
  }

  /**
   * 提取可视化目标
   */
  extractVisualizationGoals(description) {
    const goals = [];

    if (description.includes("趋势")) goals.push("展示数据趋势");
    if (description.includes("对比") || description.includes("比较"))
      goals.push("突出数据对比");
    if (description.includes("占比") || description.includes("比例"))
      goals.push("显示比例关系");
    if (description.includes("分布")) goals.push("展示数据分布");
    if (description.includes("关系") || description.includes("相关"))
      goals.push("揭示数据关系");

    if (goals.length === 0) {
      goals.push("清晰展示数据", "便于用户理解");
    }

    return goals;
  }

  /**
   * 建议主题
   */
  suggestTheme(description) {
    if (description.includes("专业") || description.includes("商务"))
      return "business";
    if (description.includes("简洁") || description.includes("简单"))
      return "minimal";
    if (description.includes("科技") || description.includes("现代"))
      return "tech";
    return "default";
  }

  /**
   * 建议交互功能
   */
  suggestInteractivity(chartType) {
    const base = ["悬停提示", "图例切换"];

    switch (chartType) {
      case "line":
      case "area":
        return [...base, "数据缩放", "时间轴"];
      case "scatter":
        return [...base, "数据筛选", "区域选择"];
      case "pie":
        return [...base, "扇区高亮", "标签显示"];
      default:
        return [...base, "数据排序"];
    }
  }

  /**
   * 提取强调重点
   */
  extractEmphasis(description) {
    if (description.includes("突出") || description.includes("强调"))
      return "highlight";
    if (description.includes("增长") || description.includes("上升"))
      return "growth";
    if (description.includes("下降") || description.includes("减少"))
      return "decline";
    return "normal";
  }

  /**
   * 基础数据分析
   */
  getBasicDataAnalysis(data) {
    if (!data || data.length === 0) {
      throw new Error("数据为空");
    }

    const sample = data[0];
    const columns = Object.keys(sample);
    const analysis = {
      rowCount: data.length,
      columns: [],
      numericColumns: [],
      textColumns: [],
      dateColumns: [],
      categoricalColumns: [],
      statistics: {},
    };

    columns.forEach((col) => {
      const values = data
        .map((row) => row[col])
        .filter((v) => v != null && v !== "");
      const numericValues = values
        .filter((v) => !isNaN(Number(v)))
        .map((v) => Number(v));
      const isNumeric = numericValues.length / values.length > 0.8;
      const isDate = values.some(
        (v) =>
          !isNaN(Date.parse(v)) && typeof v === "string" && v.match(/\d{4}/)
      );
      const uniqueValues = [...new Set(values)];
      const isCategorical =
        uniqueValues.length < values.length * 0.5 && uniqueValues.length < 20;

      const columnInfo = {
        name: col,
        type: isNumeric
          ? "numeric"
          : isDate
          ? "date"
          : isCategorical
          ? "categorical"
          : "text",
        sampleValues: values.slice(0, 5),
        uniqueCount: uniqueValues.length,
        nullCount: data.length - values.length,
      };

      // 数值列统计信息
      if (isNumeric && numericValues.length > 0) {
        columnInfo.statistics = {
          min: Math.min(...numericValues),
          max: Math.max(...numericValues),
          mean: numericValues.reduce((a, b) => a + b, 0) / numericValues.length,
          variance: this.calculateVariance(numericValues),
        };
        analysis.numericColumns.push(col);
      } else if (isDate) {
        analysis.dateColumns.push(col);
      } else if (isCategorical) {
        analysis.categoricalColumns.push(col);
      } else {
        analysis.textColumns.push(col);
      }

      analysis.columns.push(columnInfo);
      analysis.statistics[col] = columnInfo.statistics || {
        uniqueValues: uniqueValues.slice(0, 10),
      };
    });

    return analysis;
  }

  /**
   * 计算方差
   */
  calculateVariance(values) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    return (
      values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) /
      values.length
    );
  }

  /**
   * 使用AI增强配置
   */
  enhanceConfigWithAI(aiConfig, data, analysis, description, chartType) {
    const enhancedConfig = this.generateEnhancedConfig(
      data,
      analysis,
      description,
      chartType
    );

    // 合并AI建议
    if (aiConfig.title) {
      enhancedConfig.title.text = aiConfig.title || enhancedConfig.title.text;
    }

    // 应用强调效果
    if (aiConfig.customizations?.emphasis === "growth") {
      this.applyGrowthEmphasis(enhancedConfig);
    } else if (aiConfig.customizations?.emphasis === "decline") {
      this.applyDeclineEmphasis(enhancedConfig);
    }

    return enhancedConfig;
  }

  /**
   * 应用增长强调效果
   */
  applyGrowthEmphasis(config) {
    if (config.series) {
      config.series.forEach((series) => {
        if (series.type === "line") {
          series.lineStyle = { ...series.lineStyle, color: "#10b981" };
          series.itemStyle = { ...series.itemStyle, color: "#10b981" };
        }
      });
    }
  }

  /**
   * 应用下降强调效果
   */
  applyDeclineEmphasis(config) {
    if (config.series) {
      config.series.forEach((series) => {
        if (series.type === "line") {
          series.lineStyle = { ...series.lineStyle, color: "#ef4444" };
          series.itemStyle = { ...series.itemStyle, color: "#ef4444" };
        }
      });
    }
  }

  /**
   * 生成增强的基础配置
   */
  generateEnhancedConfig(data, analysis, description, chartType) {
    const colorSchemes = {
      blue: ["#3b82f6", "#1d4ed8", "#60a5fa"],
      green: ["#10b981", "#059669", "#34d399"],
      purple: ["#8b5cf6", "#7c3aed", "#a78bfa"],
      gradient: [
        {
          type: "linear",
          colorStops: [
            { offset: 0, color: "#3b82f6" },
            { offset: 1, color: "#1d4ed8" },
          ],
        },
      ],
      colorful: ["#f59e0b", "#ef4444", "#10b981", "#3b82f6", "#8b5cf6"],
    };

    const scheme = analysis.aiInsights?.colorScheme || "blue";
    const colors = colorSchemes[scheme] || colorSchemes.blue;

    switch (chartType) {
      case "line":
        return this.generateAdvancedLineChart(
          data,
          analysis,
          description,
          colors
        );
      case "bar":
        return this.generateAdvancedBarChart(
          data,
          analysis,
          description,
          colors
        );
      case "pie":
        return this.generateAdvancedPieChart(
          data,
          analysis,
          description,
          colors
        );
      case "scatter":
        return this.generateAdvancedScatterChart(
          data,
          analysis,
          description,
          colors
        );
      case "area":
        return this.generateAdvancedAreaChart(
          data,
          analysis,
          description,
          colors
        );
      default:
        return this.generateAdvancedBarChart(
          data,
          analysis,
          description,
          colors
        );
    }
  }

  /**
   * 生成高级折线图
   */
  generateAdvancedLineChart(data, analysis, description, colors) {
    const { textColumns, numericColumns, dateColumns } = analysis;
    const xAxisColumn =
      dateColumns[0] || textColumns[0] || analysis.columns[0].name;
    const yAxisColumns = numericColumns.slice(0, 3);

    return {
      title: {
        text: this.extractSmartTitle(description) || "数据趋势分析",
        left: "center",
        textStyle: {
          fontSize: 18,
          fontWeight: "bold",
          color: "#1f2937",
        },
        subtextStyle: {
          color: "#6b7280",
        },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(255, 255, 255, 0.95)",
        borderColor: "#e5e7eb",
        borderWidth: 1,
        textStyle: {
          color: "#374151",
        },
        axisPointer: {
          type: "cross",
          crossStyle: {
            color: "#9ca3af",
          },
        },
      },
      legend: {
        data: yAxisColumns,
        bottom: 10,
        textStyle: {
          color: "#4b5563",
        },
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "15%",
        top: "15%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: data.map((item) => item[xAxisColumn]),
        name: xAxisColumn,
        nameTextStyle: {
          color: "#6b7280",
        },
        axisLine: {
          lineStyle: {
            color: "#d1d5db",
          },
        },
        axisLabel: {
          color: "#6b7280",
          rotate: data.length > 8 ? 45 : 0,
        },
      },
      yAxis: {
        type: "value",
        name: yAxisColumns.join("/"),
        nameTextStyle: {
          color: "#6b7280",
        },
        axisLine: {
          lineStyle: {
            color: "#d1d5db",
          },
        },
        axisLabel: {
          color: "#6b7280",
        },
        splitLine: {
          lineStyle: {
            color: "#f3f4f6",
          },
        },
      },
      series: yAxisColumns.map((col, index) => ({
        name: col,
        type: "line",
        data: data.map((item) => Number(item[col]) || 0),
        smooth: true,
        symbol: "circle",
        symbolSize: 6,
        lineStyle: {
          width: 3,
          color: colors[index % colors.length],
        },
        itemStyle: {
          color: colors[index % colors.length],
          borderColor: "#fff",
          borderWidth: 2,
        },
        areaStyle: description.includes("面积")
          ? {
              color: {
                type: "linear",
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: colors[index % colors.length] + "40" },
                  { offset: 1, color: colors[index % colors.length] + "10" },
                ],
              },
            }
          : undefined,
        emphasis: {
          focus: "series",
        },
        animationDelay: index * 100,
      })),
      animation: true,
      animationDuration: 1500,
      animationEasing: "cubicOut",
    };
  }

  /**
   * 生成高级柱状图
   */
  generateAdvancedBarChart(data, analysis, description, colors) {
    const { textColumns, numericColumns, categoricalColumns } = analysis;
    const xAxisColumn =
      categoricalColumns[0] || textColumns[0] || analysis.columns[0].name;
    const yAxisColumns = numericColumns.slice(0, 3);

    return {
      title: {
        text: this.extractSmartTitle(description) || "数据对比分析",
        left: "center",
        textStyle: {
          fontSize: 18,
          fontWeight: "bold",
          color: "#1f2937",
        },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(255, 255, 255, 0.95)",
        borderColor: "#e5e7eb",
        borderWidth: 1,
        axisPointer: {
          type: "shadow",
          shadowStyle: {
            color: "rgba(59, 130, 246, 0.1)",
          },
        },
      },
      legend: {
        data: yAxisColumns,
        bottom: 10,
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "15%",
        top: "15%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: data.map((item) => item[xAxisColumn]),
        name: xAxisColumn,
        axisLabel: {
          rotate: data.length > 6 ? 45 : 0,
          color: "#6b7280",
        },
        axisLine: {
          lineStyle: {
            color: "#d1d5db",
          },
        },
      },
      yAxis: {
        type: "value",
        name: yAxisColumns.join("/"),
        axisLabel: {
          color: "#6b7280",
        },
        axisLine: {
          lineStyle: {
            color: "#d1d5db",
          },
        },
        splitLine: {
          lineStyle: {
            color: "#f3f4f6",
          },
        },
      },
      series: yAxisColumns.map((col, index) => ({
        name: col,
        type: "bar",
        data: data.map((item) => Number(item[col]) || 0),
        itemStyle: {
          color: colors[index % colors.length],
          borderRadius: [4, 4, 0, 0],
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: "rgba(0, 0, 0, 0.2)",
          },
        },
        animationDelay: (idx) => idx * 50,
      })),
      animation: true,
      animationDuration: 1000,
      animationEasing: "elasticOut",
    };
  }

  /**
   * 生成高级饼图
   */
  generateAdvancedPieChart(data, analysis, description, colors) {
    const { textColumns, categoricalColumns, numericColumns } = analysis;
    const nameColumn =
      categoricalColumns[0] || textColumns[0] || analysis.columns[0].name;
    const valueColumn = numericColumns[0] || analysis.columns[1].name;

    return {
      title: {
        text: this.extractSmartTitle(description) || "数据分布分析",
        left: "center",
        textStyle: {
          fontSize: 18,
          fontWeight: "bold",
          color: "#1f2937",
        },
      },
      tooltip: {
        trigger: "item",
        formatter: "{a} <br/>{b}: {c} ({d}%)",
        backgroundColor: "rgba(255, 255, 255, 0.95)",
        borderColor: "#e5e7eb",
      },
      legend: {
        orient: "horizontal",
        bottom: "bottom",
        textStyle: {
          color: "#4b5563",
        },
      },
      series: [
        {
          name: valueColumn,
          type: "pie",
          radius: ["40%", "70%"],
          center: ["50%", "45%"],
          data: data.map((item, index) => ({
            name: item[nameColumn],
            value: Number(item[valueColumn]) || 0,
            itemStyle: {
              color: colors[index % colors.length],
            },
          })),
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: "rgba(0, 0, 0, 0.5)",
            },
            label: {
              show: true,
              fontSize: 14,
              fontWeight: "bold",
            },
          },
          label: {
            show: true,
            formatter: "{b}: {d}%",
            color: "#374151",
          },
          labelLine: {
            show: true,
            lineStyle: {
              color: "#9ca3af",
            },
          },
          animationType: "scale",
          animationEasing: "elasticOut",
          animationDelay: (idx) => idx * 100,
        },
      ],
    };
  }

  /**
   * 生成高级散点图
   */
  generateAdvancedScatterChart(data, analysis, description, colors) {
    const { numericColumns } = analysis;
    const xColumn = numericColumns[0] || analysis.columns[0].name;
    const yColumn = numericColumns[1] || analysis.columns[1].name;

    return {
      title: {
        text: this.extractSmartTitle(description) || "数据分布分析",
        left: "center",
        textStyle: {
          fontSize: 18,
          fontWeight: "bold",
          color: "#1f2937",
        },
      },
      tooltip: {
        trigger: "item",
        formatter: `${xColumn}: {c[0]}<br/>${yColumn}: {c[1]}`,
        backgroundColor: "rgba(255, 255, 255, 0.95)",
        borderColor: "#e5e7eb",
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "3%",
        top: "15%",
        containLabel: true,
      },
      xAxis: {
        type: "value",
        name: xColumn,
        nameTextStyle: {
          color: "#6b7280",
        },
        axisLabel: {
          color: "#6b7280",
        },
        splitLine: {
          lineStyle: {
            color: "#f3f4f6",
          },
        },
      },
      yAxis: {
        type: "value",
        name: yColumn,
        nameTextStyle: {
          color: "#6b7280",
        },
        axisLabel: {
          color: "#6b7280",
        },
        splitLine: {
          lineStyle: {
            color: "#f3f4f6",
          },
        },
      },
      series: [
        {
          name: "数据点",
          type: "scatter",
          data: data.map((item) => [
            Number(item[xColumn]) || 0,
            Number(item[yColumn]) || 0,
          ]),
          symbolSize: 8,
          itemStyle: {
            color: colors[0],
            borderColor: "#fff",
            borderWidth: 1,
            opacity: 0.8,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: "rgba(0, 0, 0, 0.3)",
            },
          },
          animationDelay: (idx) => idx * 5,
        },
      ],
      animation: true,
      animationDuration: 1000,
    };
  }

  /**
   * 生成高级面积图
   */
  generateAdvancedAreaChart(data, analysis, description, colors) {
    const lineConfig = this.generateAdvancedLineChart(
      data,
      analysis,
      description,
      colors
    );

    // 为所有系列添加面积填充
    lineConfig.series.forEach((series, index) => {
      series.areaStyle = {
        color: {
          type: "linear",
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: colors[index % colors.length] + "60" },
            { offset: 1, color: colors[index % colors.length] + "10" },
          ],
        },
      };
    });

    lineConfig.title.text =
      this.extractSmartTitle(description) || "面积趋势分析";
    return lineConfig;
  }

  /**
   * 智能标题提取
   */
  extractSmartTitle(description) {
    if (!description) return null;

    const titlePatterns = [
      /创建(.+?)图/,
      /生成(.+?)图/,
      /制作(.+?)图/,
      /显示(.+?)的/,
      /(.+?)趋势/,
      /(.+?)分析/,
      /(.+?)对比/,
      /(.+?)统计/,
    ];

    for (const pattern of titlePatterns) {
      const match = description.match(pattern);
      if (match && match[1]) {
        return match[1].trim();
      }
    }

    return null;
  }
}

// 导出主要函数
export async function generateChartWithAI(
  data,
  description,
  conversationHistory = []
) {
  try {
    const response = await fetch("/api/charts/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data,
        description,
        conversationHistory,
      }),
    });

    if (!response.ok) {
      const error = await response.json();

      // 处理使用限制错误
      if (response.status === 429) {
        throw new Error(error.error || "使用次数已达上限，请升级订阅");
      }

      // 处理认证错误
      if (response.status === 401) {
        throw new Error("请先登录后再使用");
      }

      throw new Error(error.error || "图表生成失败");
    }

    const result = await response.json();
    return result.result;
  } catch (error) {
    console.error("AI图表生成错误:", error);
    throw error;
  }
}
